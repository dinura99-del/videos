#!/usr/bin/env node
/**
 * IPHONE SIGNIFICANT LOCATIONS — PURE 2D FLAT SWISS / APPLE EDITORIAL (v6)
 * Made by Mia | 1080×1920 @ 24fps | 1,184 frames (49.3333s)
 *
 * Pure 2D Flat Editorial Design System (Zero 3D, Zero Drop Shadows, Zero Glow):
 *   - Warm flat ivory paper (#F7F5F0) with barely-perceptible static matte paper grain
 *   - Crisp deep charcoal ink (#171716) & warm graphite (#5A564E / #8D877D)
 *   - Solid flat primary accent: Swiss Steel-Blue (#256380 on paper, #8ACAE8 on A-roll)
 *   - Supporting clean flat states: Vermilion Alert (#C94A3E) & Emerald Clear (#1E8E4E)
 *   - ZERO 3D perspective, ZERO liquid glass, ZERO UI box borders, ZERO drop shadows
 *   - ZERO map backgrounds anywhere, ZERO mouse pointers anywhere
 *   - ZERO AI clichés (no all-caps headers, no bullet/middle-dot characters)
 *   - Safe-zone stacked captions (y=1035 split / y=1045 A-roll, maxSafeW=820px)
 */
import { createCanvas, GlobalFonts, ImageData } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1184;
const FRAME_BYTES = W * H * 4;
const BENCH_ONLY = process.argv.includes('--bench');

const RAW_VIDEO = 'tmp_iphone/raw_video.mp4';
const AUDIO_WAV = 'tmp_iphone/audio_final.wav';
const OUT_MP4 = 'public/assets/made_by_mia_iphone_location_final.mp4';

// ============================================================================
// PURE 2D FLAT EDITORIAL PALETTE (Zero 3D, Zero Gradients, Zero Glow)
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

  accent: '#256380',
  accentTint: '#E4EEF3',
  accentMuted: '#C5D8E2',

  red: '#C94A3E',
  redTint: '#F6E5E3',

  green: '#1E8E4E',
  greenTint: '#E2F2E8',

  capWhite: '#FFFFFF',
  capDim: 'rgba(255, 255, 255, 0.38)',
  capAccent: '#8ACAE8',
};

// ============================================================================
// FONTS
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

// ============================================================================
// CALM APPLE / SWISS EASING & TYPOGRAPHY HELPERS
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
  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cur, y);
    cur += ctx.measureText(text[i]).width + trackPx;
  }
  ctx.restore();
}

// ============================================================================
// FLAT WARM IVORY PAPER BACKDROP (Serene, Open, Zero Clutter)
// ============================================================================
function buildFlatPaper() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);

  const rng = mulberry32(41982);
  const tile = createCanvas(256, 256);
  const gctx = tile.getContext('2d');
  const gd = gctx.createImageData(256, 256);
  for (let i = 0; i < gd.data.length; i += 4) {
    const v = 136 + (rng() - 0.5) * 30;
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

/** Quiet Swiss editorial header (clean Title Case, zero dots, zero all-caps) */
function drawSwissHeader(ctx, num, label, y = 196, alpha = 1) {
  const mx = 104;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.textBaseline = 'middle';
  ctx.font = '700 22px InterBold';
  ctx.fillStyle = C.accent;
  drawTight(ctx, num, mx, y, 0.4, 'left');
  ctx.font = '600 21px InterSemi';
  ctx.fillStyle = C.inkMute;
  drawTight(ctx, label, W - mx, y, -0.2, 'right');

  ctx.fillStyle = C.ruleLight;
  ctx.fillRect(mx, y + 26, W - mx * 2, 1.5);
  ctx.restore();
}

/** Clean flat integrated headline on warm ivory paper */
function drawEditorialHeadline(ctx, lines, centerY, lt) {
  const gap = -4;
  const metrics = lines.map((ln) => ({
    ...ln,
    h: ln.kind === 'hero' ? ln.size * 1.02 : ln.size * 1.18,
  }));
  const totalH = metrics.reduce((a, b) => a + b.h, 0) + (metrics.length - 1) * gap;
  let curY = centerY - totalH / 2;

  metrics.forEach((m, idx) => {
    const delay = idx * 0.08;
    const p = easeOutQuart(norm(lt, delay, delay + 0.34));
    const cy = curY + m.h / 2 + (1 - p) * 16;

    ctx.save();
    ctx.globalAlpha = p;
    ctx.textBaseline = 'middle';
    if (m.kind === 'hero') {
      ctx.font = `800 ${m.size}px InterExtra`;
      ctx.fillStyle = m.color || C.accent;
      drawTight(ctx, m.text, W / 2, cy, -m.size * 0.056, 'center');
    } else if (m.kind === 'serif') {
      ctx.font = HAS_SERIF ? `italic 700 ${m.size}px SerifItalic` : `600 ${m.size}px InterSemi`;
      ctx.fillStyle = m.color || C.inkSoft;
      drawTight(ctx, m.text, W / 2, cy, -m.size * 0.030, 'center');
    } else {
      ctx.font = `700 ${m.size}px InterBold`;
      ctx.fillStyle = m.color || C.ink;
      drawTight(ctx, m.text, W / 2, cy, -m.size * 0.046, 'center');
    }
    ctx.restore();

    curY += m.h + gap;
  });
}

// ============================================================================
// PURE 2D FLAT VECTOR PRIMITIVES (Zero 3D, Zero Drop Shadows, Zero Borders)
// ============================================================================
function drawFlatPin(ctx, x, y, scale = 1, color = C.red, holeCol = '#FFFFFF') {
  if (scale <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-18, -22, -24, -36, -24, -46);
  ctx.arc(0, -46, 24, Math.PI, 0, false);
  ctx.bezierCurveTo(24, -36, 18, -22, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = holeCol;
  ctx.beginPath();
  ctx.arc(0, -46, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFlatToggle(ctx, cx, cy, w, h, onFrac, onColor = C.red) {
  const f = clamp(onFrac);
  const offRGB = [208, 202, 192];
  const onRGB = onColor === C.red ? [201, 74, 62] : [37, 99, 128];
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

function drawFlatCheckCircle(ctx, cx, cy, r, p, bgCol = C.green, checkCol = '#FFFFFF') {
  if (p <= 0.02) return;
  const sc = easeOutQuart(clamp(p * 1.4));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.fillStyle = bgCol;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  const cp = clamp((p - 0.16) / 0.64);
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

function drawMiaSplitPane(ctx, arollCanvas, topY, zoomStart, zoomEnd, frac) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, topY, W, H - topY);
  ctx.clip();
  const paneH = H - topY;
  const z = lerp(zoomStart, zoomEnd, clamp(frac));
  const dRatio = W / paneH;
  const sw = W / z;
  const sh = (W / dRatio) / z;
  const sx = (W - sw) * 0.47;
  const sy = clamp(445 - (sh - 649) * 0.25, 0, H - sh);
  ctx.drawImage(arollCanvas, sx, sy, sw, sh, 0, topY, W, paneH);

  const topScrim = ctx.createLinearGradient(0, topY, 0, topY + 280);
  topScrim.addColorStop(0, 'rgba(12, 14, 16, 0.58)');
  topScrim.addColorStop(0.6, 'rgba(12, 14, 16, 0.34)');
  topScrim.addColorStop(1, 'rgba(12, 14, 16, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, topY, W, 280);
  ctx.restore();
}

// Reusable offscreen screen canvas for flat 2D iPhone Settings walkthrough
const phoneScreenC = createCanvas(448, 624);
const phoneCtx = phoneScreenC.getContext('2d');

// ============================================================================
// 7 PURE 2D FLAT EDITORIAL MOTION GRAPHICS SCENES
// ============================================================================

// SCENE 1 (0.00..3.70s) — 50/50 SPLIT: CLEAN FLAT DAILY ROUTE TIMELINE (ZERO MAP, ZERO 3D!)
function renderSceneFlatTimelineSplit(ctx, arollCanvas, paper, t) {
  const splitY = 930;
  drawMiaSplitPane(ctx, arollCanvas, splitY, 1.46, 1.54, t / 3.70);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, splitY);
  ctx.clip();
  ctx.drawImage(paper, 0, 0);

  drawSwissHeader(ctx, '01', 'Daily location log', 148);

  // Clean horizontal ruler & straight flat rail across upper stage
  const railY = 500;
  const xL = 228;
  const xR = W - 228;

  ctx.strokeStyle = C.ruleLight;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(xL, railY);
  ctx.lineTo(xR, railY);
  ctx.stroke();

  const travelP = easeInOutCubic(norm(t, 0.28, 2.38));
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(xL, railY);
  ctx.lineTo(lerp(xL, xR, travelP), railY);
  ctx.stroke();

  // Subtle flat time ticks along bottom of stage
  ctx.fillStyle = C.rule;
  for (let gx = 128; gx <= W - 128; gx += 44) {
    const major = (gx - 128) % 176 === 0;
    ctx.fillRect(gx, major ? 746 : 756, 1.5, major ? 22 : 12);
  }
  ctx.textBaseline = 'middle';
  ctx.font = '600 17px InterSemi';
  ctx.fillStyle = C.inkMute;
  drawTight(ctx, '8:00 AM', 140, 796, -0.2, 'center');
  drawTight(ctx, '12:00 PM', W / 2, 796, -0.2, 'center');
  drawTight(ctx, '6:00 PM', W - 140, 796, -0.2, 'center');

  // 3 Clean borderless flat node discs (Home, Work, Coffee)
  const nodes = [
    { x: xL, at: 0.35, col: C.accent, label: 'Home', time: '8:14 AM' },
    { x: W / 2, at: 1.25, col: C.red, label: 'Work', time: '9:02 AM' },
    { x: xR, at: 2.18, col: C.accent, label: 'Coffee', time: '5:42 PM' },
  ];

  for (const nd of nodes) {
    const sc = easeOutQuart(norm(t, nd.at, nd.at + 0.34));
    if (sc <= 0.02) continue;

    // Quiet flat concentric arrival ring
    const ringU = clamp((t - nd.at) / 0.85);
    if (ringU > 0 && ringU < 1) {
      ctx.strokeStyle = nd.col === C.red ? `rgba(201, 74, 62, ${(1 - ringU) * 0.42})` : `rgba(37, 99, 128, ${(1 - ringU) * 0.38})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nd.x, railY, 64 + ringU * 48, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(nd.x, railY);
    ctx.scale(sc, sc);
    ctx.fillStyle = C.surface;
    ctx.beginPath();
    ctx.arc(0, 0, 66, 0, Math.PI * 2);
    ctx.fill();

    drawFlatPin(ctx, 0, 26, 0.92, nd.col, '#FFFFFF');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = sc;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.ink;
    ctx.font = '800 28px InterExtra';
    drawTight(ctx, nd.label, nd.x, railY - 110, -0.6, 'center');

    // Clean flat borderless time tag below circle
    ctx.fillStyle = nd.col === C.red ? C.redTint : C.accentTint;
    ctx.beginPath();
    ctx.roundRect(nd.x - 74, railY + 96, 148, 42, 21);
    ctx.fill();
    ctx.fillStyle = nd.col;
    ctx.font = '700 20px InterBold';
    drawTight(ctx, nd.time, nd.x, railY + 117, -0.2, 'center');
    ctx.restore();
  }

  // Quiet top title directly on paper
  const titleP = easeOutCubic(norm(t, 0.04, 0.34));
  ctx.save();
  ctx.globalAlpha = titleP;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '800 40px InterExtra';
  drawTight(ctx, 'Significant Locations', W / 2, 260, -1.2, 'center');
  ctx.fillStyle = C.inkMute;
  ctx.font = '500 22px InterMed';
  drawTight(ctx, 'Every stop quietly logged', W / 2, 304, -0.2, 'center');
  ctx.restore();

  ctx.restore();

  // Razor-thin flat divider seam
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, splitY - 1, W, 2);
}

// SCENE 2 (6.75..10.37s) — FLAT SWISS SINGLE-VISIT REVEAL ("14 minutes")
function renderSceneFlatSingleVisit(ctx, paper, t) {
  const lt = t - 6.75;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '02', 'One-time visits', 196);

  // Phase 1 (0..0.96s): 3 quiet neutral discs -> merges/yields to ONE bold flat Vermilion circle!
  if (lt < 1.02) {
    const enter = easeOutQuart(norm(lt, 0.0, 0.34));
    const exit = norm(lt, 0.68, 1.02);
    const xs = [260, 540, 820];
    const labels = ['Home', 'Work', 'Coffee'];

    ctx.save();
    ctx.globalAlpha = enter * (1 - exit);
    xs.forEach((x, idx) => {
      const isCoffee = idx === 2;
      ctx.fillStyle = isCoffee ? C.redTint : C.surfaceAlt;
      ctx.beginPath();
      ctx.arc(x, 640, 88, 0, Math.PI * 2);
      ctx.fill();
      drawFlatPin(ctx, x, 666, 0.96, isCoffee ? C.red : C.inkMute, '#FFFFFF');
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isCoffee ? C.red : C.inkSoft;
      ctx.font = '700 26px InterBold';
      drawTight(ctx, labels[idx], x, 770, -0.4, 'center');
    });
    ctx.restore();
  }

  // Phase 2 (0.88..3.62s): Clean flat Vermilion Focus Circle + "14 minutes"
  if (lt >= 0.88) {
    const p = easeOutQuart(norm(lt, 0.88, 1.38));
    const ringU = norm(lt, 0.90, 1.95);
    const cy = 620;

    if (ringU > 0 && ringU < 1) {
      ctx.strokeStyle = `rgba(201, 74, 62, ${(1 - ringU) * 0.36})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(W / 2, cy, 130 + ringU * 210, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer subtle hairline ring
    ctx.strokeStyle = C.ruleLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, cy, 206, 0, Math.PI * 2);
    ctx.stroke();

    // Solid flat Vermilion circle (zero shadow, zero gradient)
    ctx.save();
    ctx.translate(W / 2, cy);
    ctx.scale(p, p);
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.arc(0, 0, 146, 0, Math.PI * 2);
    ctx.fill();
    drawFlatPin(ctx, 0, 48, 1.85, '#FFFFFF', C.red);
    ctx.restore();

    // Clean flat "14 minutes" pill directly below
    const minP = easeOutQuart(norm(lt, 1.24, 1.68));
    if (minP > 0.02) {
      ctx.save();
      ctx.globalAlpha = minP;
      ctx.translate(W / 2, 868 + (1 - minP) * 18);
      ctx.fillStyle = C.redTint;
      ctx.beginPath();
      ctx.roundRect(-164, -40, 328, 80, 40);
      ctx.fill();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = C.red;
      ctx.font = '800 38px InterExtra';
      drawTight(ctx, '14 minutes', 0, 1, -1.2, 'center');
      ctx.restore();
    }
  }

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Even places you', size: 58, kind: 'body' },
      { text: 'visited once', size: 118, kind: 'hero', color: C.red },
      { text: 'still get logged.', size: 60, kind: 'serif' },
    ],
    1315,
    lt - 0.95
  );
}

// SCENE 3 (11.83..15.65s) — FLAT 2D VERTICAL MENU CASCADE (ZERO 3D Z-TUNNEL!)
function renderSceneFlatMenuCascade(ctx, paper, t) {
  const lt = t - 11.83;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '03', 'Settings depth', 196);

  const steps = [
    { num: '01', name: 'Settings', at: 0.14 },
    { num: '02', name: 'Privacy & Security', at: 0.54 },
    { num: '03', name: 'Location Services', at: 0.94 },
    { num: '04', name: 'System Services', at: 1.34 },
    { num: '05', name: 'Significant Locations', at: 1.78, final: true },
  ];

  let activeIdx = 0;
  for (let i = 0; i < steps.length; i++) {
    if (lt >= steps[i].at) activeIdx = i;
  }

  const startY = 368;
  const rowH = 98;
  const gap = 18;
  const mx = 148;
  const rowW = W - mx * 2;
  const railX = mx - 38;

  // Vertical crisp hairline connecting the 5 levels
  const railProg = easeOutCubic(norm(lt, 0.14, 1.95));
  const topDotY = startY + rowH / 2;
  const botDotY = startY + 4 * (rowH + gap) + rowH / 2;

  ctx.strokeStyle = C.ruleLight;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(railX, topDotY);
  ctx.lineTo(railX, botDotY);
  ctx.stroke();

  ctx.strokeStyle = C.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(railX, topDotY);
  ctx.lineTo(railX, lerp(topDotY, botDotY, railProg));
  ctx.stroke();

  steps.forEach((st, idx) => {
    const ry = startY + idx * (rowH + gap);
    const cy = ry + rowH / 2;
    const isHit = idx <= activeIdx;
    const isCurrent = idx === activeIdx;
    const p = isHit ? easeOutQuart(norm(lt, st.at, st.at + 0.28)) : 0;

    // Flat dot on vertical rail
    ctx.fillStyle = isHit ? C.accent : C.rule;
    ctx.beginPath();
    ctx.arc(railX, cy, isCurrent ? 8 : 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Borderless flat row slab (zero border, zero shadow!)
    const isFinalHero = st.final && isHit;
    ctx.save();
    ctx.translate(mx + (1 - p) * 14, ry);
    ctx.fillStyle = isFinalHero ? C.accent : isCurrent ? C.accentTint : C.surface;
    ctx.beginPath();
    ctx.roundRect(0, 0, rowW, rowH, 18);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = isFinalHero ? '#FFFFFF' : isHit ? C.accent : C.inkMute;
    ctx.font = '700 22px InterBold';
    drawTight(ctx, st.num, 34, rowH / 2, 0.2, 'left');

    ctx.fillStyle = isFinalHero ? '#FFFFFF' : isHit ? C.ink : C.inkMute;
    ctx.font = isFinalHero ? '800 32px InterExtra' : '700 29px InterBold';
    drawTight(ctx, st.name, 94, rowH / 2, -0.7, 'left');

    // Right status indicator
    ctx.fillStyle = isFinalHero ? 'rgba(255,255,255,0.88)' : isHit ? C.accent : C.rule;
    ctx.font = '600 20px InterSemi';
    drawTight(ctx, st.final && isHit ? 'Default On' : isHit ? 'Open' : '', rowW - 34, rowH / 2, -0.2, 'right');
    ctx.restore();
  });

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Hidden', size: 58, kind: 'body' },
      { text: 'five menus', size: 118, kind: 'hero' },
      { text: 'deep inside settings.', size: 58, kind: 'serif' },
    ],
    1335,
    lt
  );
}

// SCENE 4 (19.71..25.00s) — 50/50 SPLIT: FLAT 2D PADLOCK -> FLAT HORIZONTAL ROUTINE TIMELINE
function renderSceneFlatPasscodeSplit(ctx, arollCanvas, paper, t) {
  const lt = t - 19.71;
  const splitY = 930;
  drawMiaSplitPane(ctx, arollCanvas, splitY, 1.48, 1.56, lt / 5.29);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, splitY);
  ctx.clip();
  ctx.drawImage(paper, 0, 0);

  drawSwissHeader(ctx, '04', 'Passcode access', 148);

  const breakP = easeOutQuart(norm(lt, 2.08, 2.55));
  const tapTimes = [0.74, 1.07, 1.41, 1.74];
  const digitsEntered = tapTimes.filter((tt) => lt >= tt).length;
  const codeChars = ['4', '8', '2', '9'];

  // Phase A (0..2.22s): Pure 2D Flat Geometric Padlock + 4 Code Slots
  if (breakP < 0.80) {
    const fadeLock = 1 - norm(breakP, 0.25, 0.80);
    ctx.save();
    ctx.translate(W / 2, 500);
    ctx.globalAlpha = fadeLock;

    const shackleLift = digitsEntered === 4 ? easeOutQuart(norm(lt, 1.76, 2.18)) * 32 : 0;
    ctx.strokeStyle = digitsEntered === 4 ? C.accent : C.ink;
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -138 - shackleLift, 68, Math.PI, 0);
    ctx.lineTo(68, -110 - shackleLift * 0.6);
    ctx.moveTo(-68, -138 - shackleLift);
    ctx.lineTo(-68, -90);
    ctx.stroke();

    // Pure flat borderless white lock body
    ctx.fillStyle = C.surface;
    ctx.beginPath();
    ctx.roundRect(-240, -120, 480, 286, 36);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = digitsEntered === 4 ? C.accent : C.inkSoft;
    ctx.font = '700 24px InterBold';
    drawTight(ctx, digitsEntered === 4 ? 'Unlocked' : 'Enter passcode', 0, -64, -0.4, 'center');

    for (let i = 0; i < 4; i++) {
      const sx = (i - 1.5) * 102;
      const entered = i < digitsEntered;
      const pop = entered ? easeOutQuart(norm(lt, tapTimes[i], tapTimes[i] + 0.20)) : 0;
      ctx.fillStyle = entered ? C.accentTint : C.surfaceAlt;
      ctx.beginPath();
      ctx.roundRect(sx - 40, -12, 80, 102, 18);
      ctx.fill();

      if (entered) {
        ctx.save();
        ctx.translate(sx, 39);
        ctx.scale(lerp(0.75, 1.0, pop), lerp(0.75, 1.0, pop));
        ctx.fillStyle = C.accent;
        ctx.font = '800 48px InterExtra';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(codeChars[i], 0, 2);
        ctx.restore();
      } else {
        ctx.fillStyle = C.inkMute;
        ctx.beginPath();
        ctx.arc(sx, 39, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Phase B (2.20..5.29s): Clean 2D Flat Horizontal Daily Routine Line
  if (breakP > 0.25) {
    const rev = norm(breakP, 0.25, 0.85);
    const lineProg = easeInOutCubic(norm(lt, 2.25, 3.60));

    ctx.save();
    ctx.globalAlpha = rev;

    ctx.fillStyle = C.redTint;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 148, 224, 296, 48, 24);
    ctx.fill();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.red;
    ctx.font = '700 21px InterBold';
    drawTight(ctx, 'Daily routine exposed', W / 2, 248, -0.3, 'center');

    const axisY = 580;
    const stops = [
      { x: 224, place: 'Home', time: '10:42 PM', col: C.accent, at: 2.35 },
      { x: 540, place: 'Office HQ', time: '9:02 AM', col: C.accent, at: 2.75 },
      { x: 856, place: 'Gym', time: '6:04 PM', col: C.red, at: 3.15 },
    ];

    ctx.strokeStyle = C.ruleLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(224, axisY);
    ctx.lineTo(856, axisY);
    ctx.stroke();

    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(224, axisY);
    ctx.lineTo(lerp(224, 856, lineProg), axisY);
    ctx.stroke();

    stops.forEach((st) => {
      const sp = easeOutQuart(norm(lt, st.at, st.at + 0.34));
      if (sp <= 0.02) return;
      ctx.save();
      ctx.translate(st.x, axisY);
      ctx.globalAlpha = rev * sp;

      // Vertical tick stem up to flat card
      ctx.strokeStyle = st.col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -68);
      ctx.stroke();

      // Flat borderless white stop card above rail
      ctx.fillStyle = C.surface;
      ctx.beginPath();
      ctx.roundRect(-124, -220, 248, 152, 20);
      ctx.fill();

      drawFlatPin(ctx, 0, -152, 0.72, st.col, '#FFFFFF');
      ctx.textBaseline = 'middle';
      ctx.fillStyle = C.ink;
      ctx.font = '800 25px InterExtra';
      drawTight(ctx, st.place, 0, -110, -0.5, 'center');

      ctx.fillStyle = st.col;
      ctx.font = '700 22px InterBold';
      drawTight(ctx, st.time, 0, 48, -0.2, 'center');

      ctx.fillStyle = st.col;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  ctx.restore();
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, splitY - 1, W, 2);
}

// SCENE 5 (27.20..39.04s) — PURE 2D FLAT IPHONE SETTINGS WALKTHROUGH (ZERO 3D, ZERO CURSOR!)
function renderSceneFlatIphoneSettings(ctx, paper, t) {
  const lt = t - 27.20;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '05', 'How to turn it off', 168);

  // 5-Step clean borderless progress pills at y = 258
  const stepNames = ['Settings', 'Privacy', 'Location', 'System', 'Significant'];
  const tapTimes = [0.22, 1.52, 3.82, 7.22, 10.22];
  let curStep = 0;
  for (let i = 0; i < tapTimes.length; i++) {
    if (lt >= tapTimes[i]) curStep = i;
  }

  ctx.save();
  ctx.textBaseline = 'middle';
  const pillW = 148;
  const gap = 14;
  const startX = W / 2 - (5 * pillW + 4 * gap) / 2;
  stepNames.forEach((nm, idx) => {
    const px = startX + idx * (pillW + gap);
    const active = idx === curStep;
    const past = idx < curStep;
    ctx.fillStyle = active ? C.accent : past ? C.accentTint : C.surfaceAlt;
    ctx.beginPath();
    ctx.roundRect(px, 236, pillW, 44, 22);
    ctx.fill();
    ctx.fillStyle = active ? '#FFFFFF' : past ? C.accent : C.inkMute;
    ctx.font = active ? '700 18px InterBold' : '600 17px InterSemi';
    drawTight(ctx, nm, px + pillW / 2, 258, -0.3, 'center');
  });
  ctx.restore();

  // Render pure flat 2D scrollable/sliding iOS Settings list onto phoneScreenC (448×624)
  const pw = 448;
  const ph = 624;
  phoneCtx.clearRect(0, 0, pw, ph);
  phoneCtx.fillStyle = C.surface;
  phoneCtx.fillRect(0, 0, pw, ph);

  const drawMenuScreen = (title, rows, scrollY = 0, activeIdx = -1, tapAge = -1, xOff = 0) => {
    phoneCtx.save();
    phoneCtx.translate(xOff, 0);

    phoneCtx.fillStyle = C.surface;
    phoneCtx.fillRect(0, 0, pw, 108);
    phoneCtx.textBaseline = 'middle';
    phoneCtx.fillStyle = C.ink;
    phoneCtx.font = '800 30px InterExtra';
    drawTight(phoneCtx, title, 30, 74, -0.9, 'left');

    phoneCtx.fillStyle = C.ruleLight;
    phoneCtx.fillRect(30, 106, pw - 60, 1.5);

    phoneCtx.save();
    phoneCtx.beginPath();
    phoneCtx.rect(0, 108, pw, ph - 108);
    phoneCtx.clip();

    rows.forEach((r, idx) => {
      const ry = 124 + idx * 88 - scrollY;
      if (ry < 30 || ry > ph) return;
      const isAct = idx === activeIdx;
      const hit = isAct && tapAge >= 0;

      phoneCtx.fillStyle = hit ? C.accent : C.paper;
      phoneCtx.beginPath();
      phoneCtx.roundRect(24, ry, pw - 48, 74, 16);
      phoneCtx.fill();

      phoneCtx.textBaseline = 'middle';
      phoneCtx.fillStyle = hit ? '#FFFFFF' : C.ink;
      phoneCtx.font = '700 22px InterBold';
      drawTight(phoneCtx, r, 48, ry + 37, -0.4, 'left');

      phoneCtx.fillStyle = hit ? '#FFFFFF' : C.inkMute;
      phoneCtx.font = '600 24px InterSemi';
      drawTight(phoneCtx, '›', pw - 48, ry + 37, 0, 'right');
    });
    phoneCtx.restore();
    phoneCtx.restore();
  };

  if (lt < 2.25) {
    const slide = easeInOutCubic(norm(lt, 1.88, 2.25));
    drawMenuScreen('Settings', ['Wi-Fi', 'Bluetooth', 'General', 'Privacy & Security', 'Battery'], 0, 3, lt - 1.52, -slide * pw);
    if (slide > 0) {
      drawMenuScreen('Privacy & Security', ['Location Services', 'Tracking', 'Contacts', 'Photos', 'Camera'], 0, -1, -1, (1 - slide) * pw);
    }
  } else if (lt < 4.55) {
    const slide = easeInOutCubic(norm(lt, 4.18, 4.55));
    drawMenuScreen('Privacy & Security', ['Location Services', 'Tracking', 'Contacts', 'Photos', 'Camera'], 0, 0, lt - 3.82, -slide * pw);
    if (slide > 0) {
      drawMenuScreen('Location Services', ['Share My Location', 'App Store', 'Camera', 'Maps', 'Photos', 'Safari', 'System Services'], 0, -1, -1, (1 - slide) * pw);
    }
  } else if (lt < 7.95) {
    const scr = easeInOutCubic(norm(lt, 5.45, 6.85)) * 212;
    const slide = easeInOutCubic(norm(lt, 7.58, 7.95));
    drawMenuScreen('Location Services', ['Share My Location', 'App Store', 'Camera', 'Maps', 'Photos', 'Safari', 'System Services'], scr, 6, lt - 7.22, -slide * pw);
    if (slide > 0) {
      drawMenuScreen('System Services', ['Cell Network Search', 'Compass Calibration', 'Emergency Calls', 'Significant Locations'], 0, -1, -1, (1 - slide) * pw);
    }
  } else {
    drawMenuScreen('System Services', ['Cell Network Search', 'Compass Calibration', 'Emergency Calls', 'Significant Locations'], 0, 3, lt - 10.22, 0);
    if (lt >= 10.45) {
      const fP = easeOutQuart(norm(lt, 10.45, 11.10));
      phoneCtx.save();
      phoneCtx.fillStyle = `rgba(255, 255, 255, ${clamp(fP * 0.96)})`;
      phoneCtx.fillRect(0, 0, pw, ph);
      drawFlatCheckCircle(phoneCtx, pw / 2, ph / 2 - 22, 54, fP, C.green, '#FFFFFF');
      phoneCtx.textBaseline = 'middle';
      phoneCtx.fillStyle = C.ink;
      phoneCtx.font = '800 28px InterExtra';
      drawTight(phoneCtx, 'Unlocked with Face ID', pw / 2, ph / 2 + 72, -0.5, 'center');
      phoneCtx.restore();
    }
  }

  // Flat Dynamic Island pill
  phoneCtx.fillStyle = C.ink;
  phoneCtx.beginPath();
  phoneCtx.roundRect(pw / 2 - 52, 14, 104, 24, 12);
  phoneCtx.fill();

  // Flat 2D sleek matte charcoal iPhone frame (ZERO 3D perspective, ZERO rotation, ZERO shadow!)
  const enter = easeOutQuart(norm(lt, 0.0, 0.36));
  const bezel = 14;
  ctx.save();
  ctx.translate(W / 2, 658 + (1 - enter) * 18);
  ctx.globalAlpha = clamp(enter * 1.4);

  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.roundRect(-pw / 2 - bezel, -ph / 2 - bezel, pw + bezel * 2, ph + bezel * 2, 46);
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 34);
  ctx.clip();
  ctx.drawImage(phoneScreenC, -pw / 2, -ph / 2, pw, ph);
  ctx.restore();

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Five quick taps', size: 58, kind: 'body' },
      { text: 'to find it.', size: 118, kind: 'hero' },
    ],
    1295,
    lt
  );
}

// SCENE 6 (39.04..44.33s) — PURE 2D FLAT COUNTER + HORIZONTAL GAUGE (0 -> 142)
function renderSceneFlatRecordsCount(ctx, paper, t) {
  const lt = t - 39.04;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '06', 'Saved records', 196);

  const countP = easeOutQuart(norm(lt, 0.42, 3.12));
  const valInt = Math.round(lerp(0, 142, countP));
  const hitHundred = valInt >= 100;
  const activeCol = hitHundred ? C.red : C.accent;

  const cx = W / 2;
  const cy = 620;

  // Quiet flat concentric hairline rings on ivory paper
  ctx.strokeStyle = C.ruleLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 244, 0, Math.PI * 2);
  ctx.stroke();

  // Clean progress arc along outer hairline (fills cleanly 0..142)
  ctx.strokeStyle = activeCol;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, 244, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(valInt / 142));
  ctx.stroke();

  // Flat white clean disc inside
  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.fill();

  drawFlatPin(ctx, cx, cy - 104, 0.92, activeCol, '#FFFFFF');

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = activeCol;
  ctx.font = '800 172px InterExtra';
  drawTight(ctx, String(valInt), cx, cy + 16, -172 * 0.058, 'center');

  ctx.fillStyle = C.inkMute;
  ctx.font = '600 22px InterSemi';
  drawTight(ctx, 'Significant locations', cx, cy + 128, -0.3, 'center');
  ctx.restore();

  // Borderless status pill underneath
  ctx.fillStyle = hitHundred ? C.redTint : C.accentTint;
  ctx.beginPath();
  ctx.roundRect(cx - 172, 920, 344, 56, 28);
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = activeCol;
  ctx.font = '700 23px InterBold';
  drawTight(ctx, hitHundred ? 'Over 100 saved places' : 'Counting saved places', cx, 948, -0.3, 'center');

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Most people find', size: 58, kind: 'body' },
      { text: '100+ places', size: 116, kind: 'hero', color: C.red },
      { text: 'quietly saved here.', size: 58, kind: 'serif' },
    ],
    1325,
    lt
  );
}

// SCENE 7 (44.33..47.50s) — PURE 2D FLAT TOGGLE OFF + EMERALD CLEAR SWEEP (ZERO 3D!)
function renderSceneFlatClearAction(ctx, paper, t) {
  const lt = t - 44.33;
  ctx.drawImage(paper, 0, 0);
  drawSwissHeader(ctx, '07', 'Turn off and clear', 196);

  const offP = easeInOutQuart(norm(lt, 0.28, 0.78));
  const isOff = offP > 0.55;
  const sweepU = easeInOutCubic(norm(lt, 1.62, 2.02));
  const cleared = lt >= 1.88;

  // Borderless flat white settings sheet (zero border, zero shadow!)
  const bx = 104;
  const by = 468;
  const bw = W - 208;
  const bh = 428;

  ctx.fillStyle = C.surface;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 24);
  ctx.fill();

  // Row 1: Significant Locations + Pure 2D Flat Toggle
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = '800 34px InterExtra';
  drawTight(ctx, 'Significant Locations', bx + 44, by + 98, -1.0, 'left');
  ctx.fillStyle = isOff ? C.accent : C.red;
  ctx.font = '600 23px InterSemi';
  drawTight(ctx, isOff ? 'Turned off' : 'Recording visits', bx + 44, by + 144, -0.3, 'left');
  ctx.restore();

  drawFlatToggle(ctx, bx + bw - 118, by + 120, 148, 82, 1 - offP, C.red);

  // Subtle internal hairline separator
  ctx.fillStyle = C.ruleLight;
  ctx.fillRect(bx + 44, by + 216, bw - 88, 1.5);

  // Row 2: Borderless "Clear History" action button with flat horizontal Emerald wipe!
  const px = bx + 44;
  const py = by + 266;
  const pw = bw - 88;
  const ph = 112;

  ctx.save();
  ctx.fillStyle = C.redTint;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 56);
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 56);
  ctx.clip();

  if (sweepU > 0.01) {
    ctx.fillStyle = C.green;
    ctx.fillRect(px, py, pw * sweepU, ph);
  }

  ctx.textBaseline = 'middle';
  if (sweepU < 0.55) {
    ctx.globalAlpha = 1 - sweepU / 0.55;
    ctx.fillStyle = C.red;
    ctx.font = '800 34px InterExtra';
    drawTight(ctx, 'Clear History (142 saved)', W / 2, py + ph / 2, -0.8, 'center');
  } else {
    ctx.globalAlpha = norm(sweepU, 0.55, 0.95);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px InterExtra';
    drawTight(ctx, 'History Cleared', W / 2 + 24, py + ph / 2, -0.8, 'center');
    drawFlatCheckCircle(ctx, W / 2 - 168, py + ph / 2, 22, norm(lt, 1.88, 2.38), '#FFFFFF', C.green);
  }
  ctx.restore();

  drawEditorialHeadline(
    ctx,
    [
      { text: 'Flip it off and tap', size: 58, kind: 'body' },
      { text: 'Clear History.', size: 118, kind: 'hero', color: cleared ? C.green : C.accent },
    ],
    1300,
    lt
  );
}

// ============================================================================
// SAFE-ZONE STACKED EDITORIAL CAPTIONS (y=1035 split / y=1045 A-roll)
// ============================================================================
const CAPTIONS = [
  {
    start: 0.05, end: 2.02, y: 1035,
    lines: [
      { kind: 'body', size: 58, words: [{ w: 'Your', at: 0.06 }, { w: 'iPhone', at: 0.30 }, { w: 'is', at: 0.66 }, { w: 'quietly', at: 0.82 }] },
      { kind: 'body', size: 58, words: [{ w: 'building', at: 1.18 }, { w: 'a', at: 1.54 }] },
      { kind: 'hero', size: 102, words: [{ w: 'secret', at: 1.62 }, { w: 'map', at: 1.84 }] },
    ],
  },
  {
    start: 2.02, end: 3.70, y: 1035,
    lines: [
      { kind: 'body', size: 60, words: [{ w: 'of', at: 2.04 }, { w: 'every', at: 2.18 }, { w: 'single', at: 2.50 }] },
      { kind: 'hero', size: 102, words: [{ w: 'address', at: 2.84 }, { w: 'you', at: 3.24 }, { w: 'visit,', at: 3.42 }] },
    ],
  },
  {
    start: 3.72, end: 6.72, y: 1045,
    lines: [
      { kind: 'body', size: 74, words: [{ w: 'down', at: 3.74 }, { w: 'to', at: 4.02 }, { w: 'the', at: 4.18 }] },
      { kind: 'hero', size: 120, words: [{ w: 'exact', at: 4.46 }, { w: 'minute', at: 4.92 }] },
      { kind: 'body', size: 72, words: [{ w: 'you', at: 5.42 }, { w: 'arrive', at: 5.66 }, { w: '&', at: 6.12 }, { w: 'leave.', at: 6.24 }] },
    ],
  },
  {
    start: 10.38, end: 11.82, y: 1045,
    lines: [
      { kind: 'body', size: 76, words: [{ w: 'And', at: 10.38 }, { w: 'you', at: 10.62 }] },
      { kind: 'hero', size: 126, words: [{ w: 'never', at: 10.82 }, { w: 'turned', at: 11.16 }, { w: 'it', at: 11.42 }, { w: 'on.', at: 11.54 }] },
    ],
  },
  {
    start: 15.65, end: 17.25, y: 1045,
    lines: [
      { kind: 'body', size: 76, words: [{ w: 'so', at: 15.65 }, { w: 'almost', at: 15.88 }] },
      { kind: 'hero', size: 124, words: [{ w: 'nobody', at: 16.28 }, { w: 'finds', at: 16.76 }, { w: 'it.', at: 17.02 }] },
    ],
  },
  {
    start: 17.30, end: 19.68, y: 1045,
    lines: [
      { kind: 'body', size: 72, words: [{ w: 'Sure,', at: 17.32 }, { w: 'Apple', at: 17.64 }, { w: 'claims', at: 18.02 }] },
      { kind: 'body', size: 72, words: [{ w: 'the', at: 18.40 }, { w: 'data', at: 18.58 }, { w: 'is', at: 18.88 }] },
      { kind: 'serif', size: 108, words: [{ w: 'encrypted,', at: 19.04 }] },
    ],
  },
  {
    start: 19.72, end: 22.45, y: 1035,
    lines: [
      { kind: 'body', size: 60, words: [{ w: 'but', at: 19.72 }, { w: 'anyone', at: 19.98 }, { w: 'with', at: 20.42 }, { w: 'your', at: 20.66 }] },
      { kind: 'hero', size: 106, words: [{ w: 'passcode', at: 20.88 }] },
      { kind: 'body', size: 58, words: [{ w: 'can', at: 21.64 }, { w: 'unlock', at: 21.84 }, { w: 'your', at: 22.14 }, { w: 'phone', at: 22.30 }] },
    ],
  },
  {
    start: 22.45, end: 24.98, y: 1035,
    lines: [
      { kind: 'body', size: 60, words: [{ w: 'and', at: 22.92 }, { w: 'see', at: 23.14 }, { w: 'your', at: 23.38 }] },
      { kind: 'hero', size: 104, words: [{ w: 'entire', at: 23.60 }, { w: 'routine.', at: 24.08 }] },
    ],
  },
  {
    start: 25.00, end: 27.18, y: 1045,
    lines: [
      { kind: 'body', size: 74, words: [{ w: 'So', at: 25.00 }, { w: 'grab', at: 25.22 }, { w: 'your', at: 25.48 }, { w: 'phone', at: 25.70 }] },
      { kind: 'hero', size: 124, words: [{ w: 'and', at: 26.02 }, { w: 'kill', at: 26.22 }, { w: 'it', at: 26.46 }] },
      { kind: 'body', size: 76, words: [{ w: 'right', at: 26.62 }, { w: 'now.', at: 26.86 }] },
    ],
  },
  {
    start: 47.50, end: 49.33, y: 1045,
    lines: [
      { kind: 'body', size: 68, words: [{ w: 'and', at: 47.50 }, { w: 'see', at: 47.70 }, { w: 'what', at: 47.90 }, { w: 'your', at: 48.08 }] },
      { kind: 'body', size: 68, words: [{ w: 'phone', at: 48.24 }, { w: 'has', at: 48.50 }, { w: 'been', at: 48.68 }] },
      { kind: 'hero', size: 118, words: [{ w: 'saving.', at: 48.88 }] },
    ],
  },
];

function drawStackedCaption(ctx, cap, t, extraAlpha = 1) {
  const inA = clamp((t - cap.start) / 0.08);
  const outA = cap.end >= 49.30 ? 1.0 : 1 - clamp((t - (cap.end - 0.06)) / 0.06);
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
      ? -ln.size * 0.060
      : isSerif
        ? -ln.size * 0.036
        : -ln.size * 0.050;
    const wordGap = Math.round(ln.size * (isHero ? 0.21 : 0.24));
    ctx.font = font;
    const widths = ln.words.map((wd) => measureTight(ctx, wd.w, track));
    const totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, widths.length - 1) * wordGap;
    const lineH = ln.size * (isHero ? 0.98 : 1.06);
    return { ...ln, isHero, isSerif, font, track, wordGap, widths, totalW, lineH };
  });

  const maxSafeW = 820;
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
      const sc = spoken ? 1 + 0.032 * Math.exp(-age * 16) : 1.0;
      const color = !spoken
        ? C.capDim
        : ln.isHero || ln.isSerif
          ? C.capAccent
          : C.capWhite;

      ctx.save();
      ctx.translate(x + ww / 2, cy);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha;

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
// LIVE A-ROLL PRESENTER + CLEAN FLAT BORDERLESS BADGES (ZERO GLASS!)
// ============================================================================
function drawPresenterFrame(ctx, arollCanvas, t) {
  let zoom = 1.22;
  if (t >= 3.70 && t < 6.75) zoom = lerp(1.22, 1.28, norm(t, 3.70, 6.75));
  else if (t >= 10.37 && t < 11.83) zoom = 1.36;
  else if (t >= 15.65 && t < 19.71) zoom = lerp(1.22, 1.27, norm(t, 15.65, 19.71));
  else if (t >= 25.00 && t < 27.20) zoom = 1.30;
  else if (t >= 47.50) zoom = lerp(1.28, 1.34, norm(t, 47.50, 49.33));

  ctx.fillStyle = '#141719';
  ctx.fillRect(0, 0, W, H);

  const sw = W / zoom;
  const sh = H / zoom;
  const sx = (W - sw) * 0.45;
  const sy = (H - sh) * 0.46;
  ctx.drawImage(arollCanvas, sx, sy, sw, sh, 0, 0, W, H);

  const band = ctx.createLinearGradient(0, 820, 0, 1280);
  band.addColorStop(0, 'rgba(10, 12, 16, 0)');
  band.addColorStop(0.32, 'rgba(10, 12, 16, 0.34)');
  band.addColorStop(0.68, 'rgba(10, 12, 16, 0.34)');
  band.addColorStop(1, 'rgba(10, 12, 16, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 820, W, 460);

  // Clean flat borderless live-time pill (zero glass/blur!)
  if (t >= 3.78 && t < 6.70) {
    const p = easeOutQuart(norm(t, 3.78, 4.18));
    const pw = 468;
    const ph = 74;
    const px = 68;
    const py = Math.round(170 + (1 - p) * 16);
    const liveMin = Math.floor(lerp(14, 42, norm(t, 4.10, 6.45)));

    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = 'rgba(23, 23, 22, 0.78)';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 37);
    ctx.fill();

    ctx.fillStyle = C.accent;
    ctx.beginPath();
    ctx.roundRect(px + 14, py + ph / 2 - 22, 44, 44, 14);
    ctx.fill();
    drawFlatPin(ctx, px + 36, py + ph / 2 + 11, 0.36, '#FFFFFF', C.accent);

    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 21px InterBold';
    drawTight(ctx, `Arrived 8:${String(liveMin).padStart(2, '0')} AM  to  Left 5:42 PM`, px + 74, py + ph / 2, -0.3, 'left');
    ctx.restore();
  }

  // Clean flat borderless encryption pill
  if (t >= 17.28 && t < 19.65) {
    const p = easeOutQuart(norm(t, 17.28, 17.68));
    const pw = 326;
    const ph = 70;
    const px = 68;
    const py = Math.round(170 + (1 - p) * 16);

    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = 'rgba(23, 23, 22, 0.78)';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 35);
    ctx.fill();

    ctx.strokeStyle = C.capAccent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(px + 38, py + ph / 2 - 5, 7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = C.capAccent;
    ctx.beginPath();
    ctx.roundRect(px + 28, py + ph / 2 - 4, 20, 15, 4);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 21px InterBold';
    ctx.textBaseline = 'middle';
    drawTight(ctx, 'End-to-end encrypted', px + 62, py + ph / 2, -0.3, 'left');
    ctx.restore();
  }
}

// ============================================================================
// SCENE SCHEDULE + CALM FLAT CROSS-DISSOLVE (0.22s)
// ============================================================================
const SCENES = [
  { id: 'hookSplit', start: 0.00,  end: 3.70 },
  { id: 'routine',   start: 6.75,  end: 10.37 },
  { id: 'fiveMenus', start: 11.83, end: 15.65 },
  { id: 'passcode',  start: 19.71, end: 25.00 },
  { id: 'settings',  start: 27.20, end: 39.04 },
  { id: 'records',   start: 39.04, end: 44.33 },
  { id: 'clear',     start: 44.33, end: 47.50 },
];
const TR = 0.22;

function isFullLightScene(id) {
  return id !== null && id !== 'hookSplit' && id !== 'passcode';
}

function renderLayer(ctx, id, arollCanvas, paper, t) {
  if (!id) drawPresenterFrame(ctx, arollCanvas, t);
  else if (id === 'hookSplit') renderSceneFlatTimelineSplit(ctx, arollCanvas, paper, t);
  else if (id === 'routine') renderSceneFlatSingleVisit(ctx, paper, t);
  else if (id === 'fiveMenus') renderSceneFlatMenuCascade(ctx, paper, t);
  else if (id === 'passcode') renderSceneFlatPasscodeSplit(ctx, arollCanvas, paper, t);
  else if (id === 'settings') renderSceneFlatIphoneSettings(ctx, paper, t);
  else if (id === 'records') renderSceneFlatRecordsCount(ctx, paper, t);
  else if (id === 'clear') renderSceneFlatClearAction(ctx, paper, t);
}

function sceneIdAt(t) {
  const s = SCENES.find((sc) => t >= sc.start && t < sc.end);
  return s ? s.id : null;
}

function drawFlatDissolve(ctx, fromC, toC, pRaw) {
  const p = easeInOutCubic(pRaw);
  ctx.drawImage(fromC, 0, 0);
  ctx.save();
  ctx.globalAlpha = p;
  ctx.drawImage(toC, 0, 0);
  ctx.restore();
}

// ============================================================================
// STREAMING FFMPEG PIPE
// ============================================================================
async function main() {
  const paper = buildFlatPaper();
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
    const sampleTimes = [1.8, 5.0, 8.5, 13.8, 22.8, 31.0, 41.5, 46.4];
    const b0 = Date.now();
    for (let rep = 0; rep < 3; rep++) {
      for (const st of sampleTimes) {
        const id = sceneIdAt(st);
        renderLayer(ctx, id, arollC, paper, st);
        for (const cap of CAPTIONS) {
          if (st >= cap.start && st <= cap.end) { drawStackedCaption(ctx, cap, st, 1); break; }
        }
        ctx.getImageData(0, 0, W, H);
      }
    }
    const elapsed = (Date.now() - b0) / 1000;
    const nFrames = sampleTimes.length * 3;
    console.log(`BENCH: ${nFrames} mixed frames in ${elapsed.toFixed(2)}s -> ${(nFrames / elapsed).toFixed(2)} fps (est total ${Math.round((TOTAL_FRAMES / (nFrames / elapsed)))}s)`);
    return;
  }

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

  const boundaries = Array.from(
    new Set(SCENES.flatMap((s) => [s.start, s.end]).filter((b) => b > 0.05 && Math.abs(b - 10.37) > 0.05))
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
        for (const cap of CAPTIONS) {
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
    `DONE Flat 2D v6 -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${frameIdx} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
