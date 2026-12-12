#!/usr/bin/env node
/**
 * WHY RED MEANS STOP & GREEN MEANS GO — CLEAN FLAT 2D MOTION GRAPHICS (1080×1920 @ 24fps)
 * 1,560 frames (65.000s exact, synced word-for-word to colors_1ab2be69.mp3)
 *
 * Strict Style Rules:
 *   - 100% FLAT 2D TYPOGRAPHY (NO 3D text, NO layered bevel extrusions)
 *   - ZERO star glints or sparkles on text/captions
 *   - Sunlit Optical Paper (#FAFBFD -> #F3F5F8 -> #EAEFF5) + Night Track (#0C1018 -> #161D2B)
 *   - Signal Red (#DC2626), Signal Amber (#F59E0B), Early Green (#65A30D), Modern Blue-Green (#0D9488)
 *   - Inter + Noto Serif Display Italic with masked reveals and clean flat ribbons
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1560; // 65.000s exact
const BENCH_ONLY = process.argv.includes('--bench');

const AUDIO_WAV = 'tmp_colors/audio_final.wav';
const OUT_MP4 = 'public/assets/made_by_mia_colors_final.mp4';

// ============================================================================
// COLOR SYSTEM
// ============================================================================
const COL = {
  bgTop: '#FAFBFD',
  bgMid: '#F3F5F8',
  bgBot: '#EAEFF5',

  darkTop: '#0C1018',
  darkBot: '#161D2B',

  ink: '#111318',
  slate: '#334155',
  inkSoft: '#525C6E',
  inkMute: '#8B95A8',
  white: '#FFFFFF',

  red: '#DC2626',
  redBright: '#EF4444',
  redDark: '#991B1B',

  amber: '#F59E0B',
  amberDark: '#D97706',

  earlyGreen: '#65A30D',
  earlyGreenLight: '#A3E635',

  blueGreen: '#0D9488',
  blueGreenBright: '#14B8A6',
  blueGreenDark: '#0F766E',

  skyBlue: '#38BDF8',
  cobalt: '#2563EB',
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

function lerpHex(hexA, hexB, t) {
  const u = clamp(t);
  const pa = parseInt(hexA.slice(1), 16);
  const pb = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, u));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, u));
  const b = Math.round(lerp(pa & 255, pb & 255, u));
  return `rgb(${r}, ${g}, ${b})`;
}

function makeToneGrad(ctx, tone, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  if (tone === 'red') {
    g.addColorStop(0, COL.redBright);
    g.addColorStop(1, COL.redDark);
  } else if (tone === 'amber') {
    g.addColorStop(0, '#FBBF24');
    g.addColorStop(1, COL.amberDark);
  } else if (tone === 'green') {
    g.addColorStop(0, COL.blueGreenBright);
    g.addColorStop(1, COL.blueGreenDark);
  } else if (tone === 'earlyGreen') {
    g.addColorStop(0, '#84CC16');
    g.addColorStop(1, '#4D7C0F');
  } else if (tone === 'cobalt') {
    g.addColorStop(0, COL.skyBlue);
    g.addColorStop(1, COL.cobalt);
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
    [-920, 290, 'rgba(15, 23, 42, 0.032)'],
    [-460, 260, 'rgba(255, 255, 255, 0.72)'],
    [-40, 210, 'rgba(15, 23, 42, 0.028)'],
    [320, 310, 'rgba(255, 255, 255, 0.62)'],
    [760, 300, 'rgba(15, 23, 42, 0.032)'],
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
    const v = 128 + (rng() - 0.5) * 22;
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
// CLEAN FLAT 2D TYPOGRAPHY HELPERS (STRICTLY NO 3D TEXT, NO STAR GLINTS)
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

  if (shadow === 'soft') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.10)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
  } else if (shadow === 'dark') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 16;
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
    tone = 'ink', // 'red' | 'green' | 'earlyGreen' | 'amber' | 'cobalt' | 'ink'
    textColor = COL.white,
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
    color: textColor,
    alpha: clamp((p - 0.08) * 3.0),
  });
  ctx.restore();
  ctx.restore();
}

function drawSignalDisc(ctx, cx, cy, r, fillColor, progress, opts = {}) {
  const {
    label = '',
    sub = '',
    textColor = COL.white,
    strokeColor = 'rgba(17, 19, 24, 0.14)',
    glow = 0,
    alpha = 1,
  } = opts;
  const sc = springSettle(clamp(progress));
  if (sc <= 0.01 || alpha <= 0.005) return;

  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);

  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.65);
    g.addColorStop(0, glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clean outer aluminum bezel ring
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = COL.white;
  ctx.beginPath();
  ctx.arc(0, 0, r + 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner pure signal disc
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  if (label) {
    drawTight(ctx, label, 0, sub ? -12 : 0, {
      font: `800 ${Math.round(r * 0.42)}px InterExtraBold`,
      tracking: -1.6,
      color: textColor,
    });
  }
  if (sub) {
    drawTight(ctx, sub, 0, r * 0.34, {
      font: `italic 700 ${Math.round(r * 0.22)}px SerifBoldItalic`,
      color: textColor,
      alpha: 0.9,
    });
  }
  ctx.restore();
}

// Minimalist flat 2D Steam Locomotive + Tender profile
function drawEarlyTrain(ctx, cx, cy, scale, color = COL.ink) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;

  // Boiler & cab
  ctx.beginPath();
  ctx.roundRect(-140, -56, 230, 68, 10);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-165, -96, 86, 108, 8);
  ctx.fill();
  // Smokestack funnel
  ctx.beginPath();
  ctx.moveTo(48, -56);
  ctx.lineTo(36, -104);
  ctx.lineTo(74, -104);
  ctx.lineTo(64, -56);
  ctx.closePath();
  ctx.fill();
  // Cowcatcher nose
  ctx.beginPath();
  ctx.moveTo(90, -10);
  ctx.lineTo(132, 16);
  ctx.lineTo(90, 16);
  ctx.closePath();
  ctx.fill();
  // Headlight glow disc
  ctx.fillStyle = COL.amber;
  ctx.beginPath();
  ctx.arc(98, -42, 10, 0, Math.PI * 2);
  ctx.fill();

  // Crisp flat wheels
  ctx.fillStyle = color;
  for (const wx of [-125, -45, 22, 68]) {
    ctx.beginPath();
    ctx.arc(wx, 24, wx < 0 ? 22 : 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.bgMid;
    ctx.beginPath();
    ctx.arc(wx, 24, wx < 0 ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
  }
  ctx.restore();
}

// ============================================================================
// ACT 1 (0.00..7.40s) — MILLIONS OF COLORS -> RED FOR STOP, GREEN FOR GO
// ============================================================================
function renderAct1(ctx, sunlitBg, t) {
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(t, 0.08, 0.65));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  // Headline synced to 0.00..7.15s
  if (t < 2.65) {
    const out = 1 - easeOutCubic(norm(t, 2.38, 2.65));
    drawMaskedText(ctx, 'Out of millions of colors', W * 0.5, 390, norm(t, 0.06, 0.45), {
      font: '700 46px InterBold',
      tracking: -1.4,
      color: COL.ink,
      alpha: out,
      bandH: 76,
    });
    drawTight(ctx, 'on Earth', W * 0.5, 466, {
      font: 'italic 700 44px SerifBoldItalic',
      color: COL.inkSoft,
      alpha: easeOutCubic(norm(t, 1.35, 1.85)) * out,
    });
  } else {
    drawMaskedText(ctx, 'Why did almost every country pick', W * 0.5, 380, norm(t, 2.70, 3.18), {
      font: '600 40px InterSemiBold',
      tracking: -0.9,
      color: COL.inkSoft,
      bandH: 72,
    });
    drawFlatHeroText(ctx, 'RED  &  GREEN', W * 0.5, 480, 84, norm(t, 4.10, 4.75), {
      color: COL.ink,
    });
  }

  // Spectrum Color Wheel (0..3.6s) smoothly collapsing into Red & Green signal discs
  const wheelFade = 1 - easeInOutCubic(norm(t, 3.60, 4.35));
  const cx = W * 0.5;
  const cy = 980;

  if (wheelFade > 0.01) {
    const enter = easeOutCubic(norm(t, 0.15, 0.90));
    const nBars = 24;
    const rot = t * 0.55;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = wheelFade;
    for (let i = 0; i < nBars; i++) {
      const a = rot + (i / nBars) * Math.PI * 2;
      const hue = Math.round((i / nBars) * 360);
      const rIn = lerp(40, 115, enter);
      const rOut = lerp(60, 290, enter);
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = `hsl(${hue}, 82%, 54%)`;
      ctx.beginPath();
      ctx.roundRect(rIn, -14, rOut - rIn, 28, 14);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.arc(0, 0, 86 * enter, 0, Math.PI * 2);
    ctx.fill();
    drawTight(ctx, '10M+', 0, 0, {
      font: '800 44px InterExtraBold',
      tracking: -1.6,
      color: COL.ink,
      alpha: enter,
    });
    ctx.restore();
  }

  // Red for Stop (4.25s) glides left cleanly (5.20..5.72s) before Green for Go pops in (5.72s)
  const redP = norm(t, 4.25, 4.90);
  const greenP = norm(t, 5.72, 6.38);
  const redX = lerp(cx, cx - 220, easeInOutCubic(norm(t, 5.20, 5.72)));

  if (redP > 0.01) {
    drawSignalDisc(ctx, redX, cy, 152, COL.red, redP, {
      label: 'STOP',
      sub: 'Red',
      glow: 'rgba(220, 38, 38, 0.16)',
    });
  }
  if (greenP > 0.01) {
    drawSignalDisc(ctx, cx + 220, cy, 152, COL.blueGreen, greenP, {
      label: 'GO',
      sub: 'Green',
      glow: 'rgba(13, 148, 136, 0.16)',
    });
  }
}

// ============================================================================
// ACT 2 (7.40..14.00s) — EARLY TRAINS, LIGHT WAVES, MAJOR FLAW WITH GREEN
// ============================================================================
function renderAct2(ctx, sunlitBg, t) {
  const lt = t - 7.40;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  drawMaskedText(ctx, 'The answer starts with', W * 0.5, 360, norm(lt, 0.10, 0.50), {
    font: 'italic 700 46px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 74,
  });

  // Sub-beat A: Early trains (lt 0..2.65s)
  if (lt < 2.65) {
    const out = 1 - easeOutCubic(norm(lt, 2.38, 2.65));
    drawRibbonText(ctx, 'Early trains', W * 0.5, 464, 66, norm(lt, 0.85, 1.35), {
      padX: 30,
      padY: 12,
      tone: 'ink',
      alpha: out,
    });
    const tx = lerp(-240, W * 0.5, easeOutCubic(norm(lt, 0.35, 2.25)));
    ctx.save();
    ctx.globalAlpha = out;
    ctx.strokeStyle = COL.ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(120, 1020);
    ctx.lineTo(W - 120, 1020);
    ctx.stroke();
    drawEarlyTrain(ctx, tx, 974, 1.35, COL.ink);
    ctx.restore();
    return;
  }

  // Sub-beat B: Light waves (lt 2.65..3.85s)
  if (lt < 3.85) {
    const out = 1 - easeOutCubic(norm(lt, 3.60, 3.85));
    drawRibbonText(ctx, 'Light waves', W * 0.5, 464, 66, norm(lt, 2.70, 3.12), {
      padX: 30,
      padY: 12,
      tone: 'red',
      alpha: out,
    });
    ctx.save();
    ctx.globalAlpha = out * easeOutCubic(norm(lt, 2.68, 3.05));
    for (let w = 0; w < 3; w++) {
      ctx.strokeStyle = [COL.red, COL.amber, COL.blueGreen][w];
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const freq = [0.011, 0.017, 0.024][w];
      const y0 = 840 + w * 110;
      for (let x = 140; x <= W - 140; x += 8) {
        const y = y0 + Math.sin(x * freq - lt * 9.0) * 34;
        if (x === 140) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Sub-beat C: Major flaw with green itself (lt 3.85..6.60s)
  drawRibbonText(ctx, 'A major flaw with green', W * 0.5, 464, 58, norm(lt, 3.92, 4.45), {
    padX: 28,
    padY: 12,
    tone: 'earlyGreen',
  });

  const cx = W * 0.5;
  const cy = 960;
  drawSignalDisc(ctx, cx, cy, 185, COL.earlyGreen, norm(lt, 3.95, 4.55));

  // Sharp Minus / Flaw Crack Bar cutting across green lens
  const barP = easeOutExpo(norm(lt, 4.65, 5.25));
  if (barP > 0.01) {
    ctx.save();
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.roundRect(cx - 110 * barP, cy - 16, 220 * barP, 32, 16);
    ctx.fill();
    ctx.restore();
  }
  drawTight(ctx, 'Weakness built into the physics', cx, 1260, {
    font: 'italic 700 38px SerifBoldItalic',
    color: COL.inkSoft,
    alpha: easeOutCubic(norm(lt, 4.90, 5.45)),
  });
}

// ============================================================================
// ACT 3 (14.00..25.55s) — RED LONG WAVELENGTH CUTS THROUGH FOG, RAIN & DUST
// ============================================================================
function renderAct3(ctx, sunlitBg, t) {
  const lt = t - 14.00;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  // Sub-beat 3A (lt 0..4.05s): Longest Wavelength (650 nm Red vs 450 nm Short)
  if (lt < 4.05) {
    const out = 1 - easeOutCubic(norm(lt, 3.78, 4.05));
    drawMaskedText(ctx, 'Red light has one of the', W * 0.5, 340, norm(lt, 0.12, 0.52), {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'longest wavelengths', W * 0.5, 434, 62, norm(lt, 1.35, 1.90), {
      padX: 30,
      padY: 12,
      tone: 'red',
      alpha: out,
    });

    // Long Smooth 650 nm Red Wave vs Short 450 nm Blue Wave
    const waveEnter = easeOutCubic(norm(lt, 0.08, 0.85));
    const maxX = lerp(140, W - 140, waveEnter);
    ctx.save();
    ctx.globalAlpha = out;
    // Red 650nm
    ctx.strokeStyle = COL.red;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = 140; x <= maxX; x += 6) {
      const y = 800 + Math.sin(x * 0.013 - lt * 6.5) * 62;
      if (x === 140) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawTight(ctx, 'RED  ·  650 nm (long wave)', W * 0.5, 696, {
      font: '700 32px InterBold',
      tracking: -0.6,
      color: COL.red,
      alpha: clamp(waveEnter * 1.4),
    });

    // Short 450nm comparison
    ctx.strokeStyle = COL.inkMute;
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let x = 140; x <= maxX; x += 6) {
      const y = 1070 + Math.sin(x * 0.042 - lt * 9.5) * 44;
      if (x === 140) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawTight(ctx, 'SHORTER WAVES  ·  450–520 nm', W * 0.5, 1170, {
      font: '700 28px InterBold',
      tracking: -0.4,
      color: COL.inkMute,
      alpha: clamp(waveEnter * 1.4),
    });
    ctx.restore();
    return;
  }

  // Sub-beat 3B (lt 4.05..8.15s): Fog, Rain, and Dust Scattering Demo
  if (lt < 8.15) {
    const out = 1 - easeOutCubic(norm(lt, 7.88, 8.15));
    drawMaskedText(ctx, 'Spreads out less in', W * 0.5, 340, norm(lt, 4.10, 4.55), {
      font: '600 44px InterSemiBold',
      tracking: -1.0,
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'fog, rain, and dust', W * 0.5, 434, 62, norm(lt, 5.45, 6.00), {
      padX: 30,
      padY: 12,
      tone: 'red',
      alpha: out,
    });

    // Translucent Mist/Particle Field at center
    ctx.save();
    ctx.globalAlpha = out;
    const mistG = ctx.createLinearGradient(280, 0, 800, 0);
    mistG.addColorStop(0, 'rgba(148, 163, 184, 0)');
    mistG.addColorStop(0.5, 'rgba(148, 163, 184, 0.28)');
    mistG.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = mistG;
    ctx.fillRect(280, 640, 520, 620);

    // Fog particles
    const rng = mulberry32(650);
    for (let i = 0; i < 42; i++) {
      const px = 340 + rng() * 400 + Math.sin(lt * 1.8 + i) * 14;
      const py = 680 + rng() * 540;
      const pr = 5 + rng() * 14;
      ctx.fillStyle = 'rgba(100, 116, 139, 0.26)';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Long Red Wave passes CLEANLY across fog unbroken
    const beamP = easeOutCubic(norm(lt, 4.25, 5.30));
    ctx.strokeStyle = COL.red;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = 140; x <= lerp(140, W - 140, beamP); x += 8) {
      const y = 820 + Math.sin(x * 0.015 - lt * 6.0) * 28;
      if (x === 140) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Short Blue/Green beam scatters into diffused dots mid-fog
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let x = 140; x <= 460; x += 8) {
      const y = 1090 + Math.sin(x * 0.045 - lt * 8.0) * 22;
      if (x === 140) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Scattered rays fanning out
    for (const ang of [-0.55, -0.25, 0.25, 0.55]) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(460, 1090);
      ctx.lineTo(460 + Math.cos(ang) * 240, 1090 + Math.sin(ang) * 240);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Sub-beat 3C (lt 8.15..11.55s): Spotted from far away
  drawMaskedText(ctx, 'So your eye spots a stop signal', W * 0.5, 360, norm(lt, 8.20, 8.65), {
    font: '600 42px InterSemiBold',
    tracking: -1.0,
    color: COL.inkSoft,
    bandH: 72,
  });
  drawRibbonText(ctx, 'from far away', W * 0.5, 456, 66, norm(lt, 9.55, 10.10), {
    padX: 30,
    padY: 12,
    tone: 'red',
  });

  // Horizon perspective rail lines converging on crisp glowing Red beacon
  const distP = easeOutCubic(norm(lt, 8.25, 9.60));
  const vx = W * 0.5;
  const vy = 900;
  ctx.save();
  ctx.strokeStyle = 'rgba(17, 19, 24, 0.28)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(vx - 340, 1460);
  ctx.lineTo(vx - 18, vy + 70);
  ctx.moveTo(vx + 340, 1460);
  ctx.lineTo(vx + 18, vy + 70);
  ctx.stroke();
  ctx.restore();

  // Pulsing Red Distance Beacon
  const pulse = 1 + Math.sin(lt * 7) * 0.08;
  drawSignalDisc(ctx, vx, vy, 78 * pulse, COL.red, distP, {
    glow: 'rgba(220, 38, 38, 0.28)',
  });
}

// ============================================================================
// ACT 4 (25.55..32.00s) — EARLY RAILWAYS USED WHITE FOR GO -> DANGEROUS MISTAKE
// ============================================================================
function renderAct4(ctx, sunlitBg, t) {
  const lt = t - 25.55;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  if (lt < 3.40) {
    const out = 1 - easeOutCubic(norm(lt, 3.12, 3.40));
    drawMaskedText(ctx, 'Early railways actually used', W * 0.5, 360, norm(lt, 0.12, 0.55), {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawFlatHeroText(ctx, 'WHITE  =  GO', W * 0.5, 470, 82, norm(lt, 1.35, 1.95), {
      color: COL.ink,
      alpha: out,
    });
  } else {
    drawMaskedText(ctx, 'That turned out to be a', W * 0.5, 360, norm(lt, 3.45, 3.90), {
      font: 'italic 700 46px SerifBoldItalic',
      color: COL.inkSoft,
      bandH: 74,
    });
    drawRibbonText(ctx, 'dangerous mistake', W * 0.5, 464, 62, norm(lt, 4.45, 5.05), {
      padX: 30,
      padY: 12,
      tone: 'red',
    });
  }

  // Minimalist Signal Lantern Housing glowing bright White -> Red Error Cross
  const cx = W * 0.5;
  const cy = 960;
  const enter = springSettle(norm(lt, 0.20, 0.85));
  const errP = easeOutExpo(norm(lt, 4.30, 4.95));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(enter, enter);

  // Clean vertical mast & lantern box
  ctx.fillStyle = COL.ink;
  ctx.beginPath();
  ctx.roundRect(-24, 150, 48, 320, 12);
  ctx.fill();

  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = COL.ink;
  ctx.beginPath();
  ctx.roundRect(-168, -190, 336, 360, 48);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Pure White Signal Lens
  const wg = ctx.createRadialGradient(0, -10, 10, 0, -10, 155);
  wg.addColorStop(0, '#FFFFFF');
  wg.addColorStop(0.7, '#F8FAFC');
  wg.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(0, -10, 118, 0, Math.PI * 2);
  ctx.fill();

  // Sharp Red Cross over White Lens when "dangerous mistake" hits
  if (errP > 0.01) {
    ctx.strokeStyle = COL.red;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    const d = 66 * errP;
    ctx.beginPath();
    ctx.moveTo(-d, -10 - d);
    ctx.lineTo(d, -10 + d);
    ctx.moveTo(d, -10 - d);
    ctx.lineTo(-d, -10 + d);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// ACT 5 (32.00..39.10s) — DARK NIGHT TRACK: BROKEN RED LENS & BRIGHT LIGHT TRAP
// ============================================================================
function renderAct5(ctx, nightBg, t) {
  const lt = t - 32.00;
  ctx.drawImage(nightBg, 0, 0);

  // Night Perspective Railway Tracks
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(140, H);
  ctx.lineTo(W * 0.5 - 32, 1060);
  ctx.moveTo(W - 140, H);
  ctx.lineTo(W * 0.5 + 32, 1060);
  ctx.stroke();
  // Sleepers
  for (let i = 0; i < 8; i++) {
    const u = Math.pow(i / 8, 1.65);
    const y = lerp(1080, 1860, u);
    const hw = lerp(42, 380, u);
    ctx.lineWidth = lerp(2, 10, u);
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - hw, y);
    ctx.lineTo(W * 0.5 + hw, y);
    ctx.stroke();
  }
  ctx.restore();

  // Sub-headline (lt 0..3.9s vs 3.9..7.1s)
  if (lt < 3.90) {
    const out = 1 - easeOutCubic(norm(lt, 3.62, 3.90));
    drawMaskedText(ctx, 'If a red lens broke,', W * 0.5, 340, norm(lt, 0.12, 0.55), {
      font: '700 46px InterBold',
      tracking: -1.3,
      color: COL.white,
      alpha: out,
      bandH: 74,
    });
    drawTight(ctx, 'or a bright light sat near the track', W * 0.5, 424, {
      font: 'italic 600 36px SerifItalic',
      color: 'rgba(255,255,255,0.78)',
      alpha: easeOutCubic(norm(lt, 1.75, 2.30)) * out,
    });
  } else {
    drawMaskedText(ctx, 'Drivers saw white', W * 0.5, 340, norm(lt, 3.95, 4.40), {
      font: '800 54px InterExtraBold',
      tracking: -1.6,
      color: COL.white,
      bandH: 80,
    });
    drawRibbonText(ctx, 'thought the line was clear', W * 0.5, 444, 54, norm(lt, 4.95, 5.55), {
      padX: 28,
      padY: 12,
      onLight: false,
      tone: 'red',
    });
  }

  // Signal Mast on Left + Stray White Light on Right
  const mx = W * 0.5 - 150;
  const my = 860;
  const breakP = easeOutCubic(norm(lt, 1.05, 1.75));
  const strayA = easeOutCubic(norm(lt, 2.40, 3.00));

  ctx.save();
  // Mast pole & head
  ctx.fillStyle = '#334155';
  ctx.fillRect(mx - 12, my, 24, 340);
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(mx - 76, my - 90, 152, 180, 28);
  ctx.fill();

  // Underlying Bright White Bulb exposed as Red glass shatters!
  const wg = ctx.createRadialGradient(mx, my, 6, mx, my, 175);
  wg.addColorStop(0, 'rgba(255, 255, 255, 1)');
  wg.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
  wg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(mx, my, 175, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COL.white;
  ctx.beginPath();
  ctx.arc(mx, my, 50, 0, Math.PI * 2);
  ctx.fill();

  // Red glass shards breaking & dropping cleanly
  if (breakP < 0.98) {
    const shards = [
      [-1, -1, -28, -0.35],
      [1, -1, 28, 0.35],
      [-1, 1, -36, -0.55],
      [1, 1, 36, 0.55],
    ];
    for (const [sx, sy, vx, rot] of shards) {
      ctx.save();
      ctx.globalAlpha = 1 - breakP;
      ctx.translate(mx + vx * breakP, my + breakP * breakP * 260);
      ctx.rotate(rot * breakP);
      ctx.fillStyle = COL.red;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sx * 54, 0);
      ctx.lineTo(sx * 38, sy * 38);
      ctx.lineTo(0, sy * 54);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Nearby Bright Trackside White Lamp on right
  if (strayA > 0.01) {
    const lx = W * 0.5 + 210;
    const ly = 910;
    ctx.globalAlpha = strayA;
    ctx.fillStyle = '#334155';
    ctx.fillRect(lx - 8, ly, 16, 260);
    const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 150);
    lg.addColorStop(0, 'rgba(255, 255, 255, 1)');
    lg.addColorStop(0.4, 'rgba(255, 255, 255, 0.48)');
    lg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.arc(lx, ly, 36, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// ACT 6 (39.10..43.80s) — SWITCH TO GREEN + MINUS REVEAL
// ============================================================================
function renderAct6(ctx, sunlitBg, t) {
  const lt = t - 39.10;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  drawMaskedText(ctx, 'So railways switched to', W * 0.5, 360, norm(lt, 0.12, 0.52), {
    font: '600 44px InterSemiBold',
    tracking: -1.0,
    color: COL.inkSoft,
    bandH: 72,
  });

  drawFlatHeroText(ctx, 'GREEN', W * 0.5, 470, 96, norm(lt, 0.70, 1.25), {
    color: COL.earlyGreen,
  });

  // White Disc sliding out while Early Green slides smoothly into place
  const swapP = easeInOutCubic(norm(lt, 0.45, 1.35));
  const cx = W * 0.5;
  const cy = 960;

  if (swapP < 0.95) {
    drawSignalDisc(ctx, cx - swapP * 420, cy, 165, COL.white, 1, {
      label: 'WHITE',
      textColor: COL.inkSoft,
      alpha: 1 - swapP,
    });
  }
  drawSignalDisc(ctx, cx + (1 - swapP) * 420, cy, 175, COL.earlyGreen, clamp(swapP * 1.4), {
    label: 'GO',
    glow: 'rgba(101, 163, 13, 0.16)',
  });

  // Minus badge ("but green came with a minus")
  const minusP = easeOutExpo(norm(lt, 2.75, 3.45));
  if (minusP > 0.01) {
    drawRibbonText(ctx, '−  Came with a minus', cx, 1280, 54, minusP, {
      padX: 30,
      padY: 12,
      tone: 'red',
    });
  }
}

// ============================================================================
// ACT 7 (43.80..52.20s) — GREEN WEAK IN FOG + EASILY CONFUSED
// ============================================================================
function renderAct7(ctx, sunlitBg, t) {
  const lt = t - 43.80;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  // Sub-beat 7A (lt 0..4.55s): Red cuts through fog vs Early Green fades in fog
  if (lt < 4.55) {
    const out = 1 - easeOutCubic(norm(lt, 4.28, 4.55));
    drawMaskedText(ctx, 'Green light does not cut through', W * 0.5, 350, norm(lt, 0.12, 0.55), {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'fog or distance', W * 0.5, 444, 62, norm(lt, 1.35, 1.95), {
      padX: 30,
      padY: 12,
      tone: 'earlyGreen',
      alpha: out,
    });

    // Side-by-side optical fog visibility comparison
    const fogX = 160;
    const fogW = W - 320;
    const redX = W * 0.5 - 200;
    const grnX = W * 0.5 + 200;
    const cy = 940;

    ctx.save();
    ctx.globalAlpha = out;
    drawSignalDisc(ctx, redX, cy, 120, COL.red, 1, { glow: 'rgba(220, 38, 38, 0.25)' });
    drawSignalDisc(ctx, grnX, cy, 120, COL.earlyGreen, 1);

    // Drifting fog blanket over both — Red cuts clearly through, Green fades heavily!
    const fogDensity = easeOutCubic(norm(lt, 0.70, 2.30));
    const fg = ctx.createLinearGradient(0, cy - 220, 0, cy + 220);
    fg.addColorStop(0, `rgba(241, 245, 249, ${0.10 * fogDensity})`);
    fg.addColorStop(0.5, `rgba(226, 232, 240, ${0.86 * fogDensity})`);
    fg.addColorStop(1, `rgba(241, 245, 249, ${0.10 * fogDensity})`);
    ctx.fillStyle = fg;
    ctx.fillRect(grnX - 180, cy - 190, 360, 380);

    // Light fog over Red (keeps high contrast!)
    ctx.fillStyle = `rgba(241, 245, 249, ${0.26 * fogDensity})`;
    ctx.fillRect(redX - 180, cy - 190, 360, 380);

    drawTight(ctx, 'RED  ·  Strong', redX, cy + 195, {
      font: '700 32px InterBold',
      color: COL.red,
    });
    drawTight(ctx, 'GREEN  ·  Fades', grnX, cy + 195, {
      font: '700 32px InterBold',
      color: COL.inkSoft,
    });
    ctx.restore();
    return;
  }

  // Sub-beat 7B (lt 4.55..8.40s): Early versions easily confused with other lights
  drawMaskedText(ctx, 'Early versions could easily get', W * 0.5, 350, norm(lt, 4.60, 5.05), {
    font: '600 40px InterSemiBold',
    tracking: -0.9,
    color: COL.inkSoft,
    bandH: 72,
  });
  drawRibbonText(ctx, 'confused with other lights', W * 0.5, 444, 54, norm(lt, 6.20, 6.80), {
    padX: 28,
    padY: 12,
    tone: 'ink',
  });

  // 4 Similar Pale Lamps Clustering Together
  const lights = [
    [-210, 820, '#D9F99D', 'Early Green'],
    [210, 820, '#FEF08A', 'Street Lamp'],
    [-210, 1130, '#E2E8F0', 'Porch Light'],
    [210, 1130, '#BAE6FD', 'Shop Sign'],
  ];
  for (let idx = 0; idx < lights.length; idx++) {
    const [dx, ly, col, lbl] = lights[idx];
    const p = norm(lt, 4.70 + idx * 0.22, 5.35 + idx * 0.22);
    drawSignalDisc(ctx, W * 0.5 + dx, ly, 96, col, p, {
      strokeColor: 'rgba(15, 23, 42, 0.10)',
    });
    drawTight(ctx, lbl, W * 0.5 + dx, ly + 136, {
      font: 'italic 600 28px SerifItalic',
      color: COL.inkSoft,
      alpha: clamp(p * 1.4),
    });
  }
}

// ============================================================================
// ACT 8 (52.20..60.00s) — ADDED YELLOW WARNING + TUNED TOWARD BLUE-GREEN
// ============================================================================
function renderAct8(ctx, sunlitBg, t) {
  const lt = t - 52.20;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 940 - 380);
  ctx.restore();

  // Sub-beat 8A (lt 0..4.35s): Engineers added YELLOW in between
  if (lt < 4.35) {
    const out = 1 - easeOutCubic(norm(lt, 4.08, 4.35));
    drawMaskedText(ctx, 'So engineers added', W * 0.5, 340, norm(lt, 0.12, 0.52), {
      font: 'italic 700 46px SerifBoldItalic',
      color: COL.inkSoft,
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'YELLOW warning', W * 0.5, 434, 62, norm(lt, 1.05, 1.65), {
      padX: 30,
      padY: 12,
      tone: 'amber',
      textColor: COL.ink,
      alpha: out,
    });

    // Traffic Signal Housing Expanding Vertically to Insert Yellow Between Red & Green
    const splitP = springSettle(norm(lt, 1.25, 2.25));
    const cx = W * 0.5;
    const cy = 970;
    const boxH = lerp(470, 670, splitP);

    ctx.save();
    ctx.globalAlpha = out;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.20)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = COL.ink;
    ctx.beginPath();
    ctx.roundRect(cx - 135, cy - boxH * 0.5, 270, boxH, 54);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const redY = cy - lerp(110, 205, splitP);
    const grnY = cy + lerp(110, 205, splitP);

    // Red
    ctx.fillStyle = COL.red;
    ctx.beginPath();
    ctx.arc(cx, redY, 76, 0, Math.PI * 2);
    ctx.fill();

    // Green
    ctx.fillStyle = COL.earlyGreen;
    ctx.beginPath();
    ctx.arc(cx, grnY, 76, 0, Math.PI * 2);
    ctx.fill();

    // Yellow appearing smoothly right in between!
    if (splitP > 0.25) {
      const ySc = clamp((splitP - 0.25) / 0.75);
      ctx.fillStyle = COL.amber;
      ctx.beginPath();
      ctx.arc(cx, cy, 76 * ySc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Sub-beat 8B (lt 4.35..7.80s): Tuned green toward a cleaner Blue-Green shade
  const tuneP = easeInOutCubic(norm(lt, 4.95, 6.45));
  drawMaskedText(ctx, 'And tuned green toward a', W * 0.5, 340, norm(lt, 4.40, 4.85), {
    font: '600 42px InterSemiBold',
    tracking: -1.0,
    color: COL.inkSoft,
    bandH: 72,
  });
  drawRibbonText(ctx, 'blue-green shade', W * 0.5, 434, 62, norm(lt, 5.45, 6.05), {
    padX: 30,
    padY: 12,
    tone: 'green',
  });

  const curCol = lerpHex('#65A30D', '#0D9488', tuneP);
  drawSignalDisc(ctx, W * 0.5, 920, 178, curCol, 1, {
    label: 'GO',
    sub: tuneP < 0.5 ? '530 nm' : '505 nm',
    glow: 'rgba(13, 148, 136, 0.22)',
  });

  // Clean Color Spectrum Calibration Track underneath
  const tx = 240;
  const tw = W - 480;
  const ty = 1230;
  const barG = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  barG.addColorStop(0, '#84CC16');
  barG.addColorStop(1, '#0D9488');
  ctx.fillStyle = barG;
  ctx.beginPath();
  ctx.roundRect(tx, ty - 12, tw, 24, 12);
  ctx.fill();

  const knobX = lerp(tx + 18, tx + tw - 18, tuneP);
  ctx.fillStyle = COL.white;
  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(knobX, ty, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawTight(ctx, 'Yellow-Green', tx + 60, ty + 54, {
    font: '600 26px InterSemiBold',
    color: COL.inkMute,
  });
  drawTight(ctx, 'Blue-Green', tx + tw - 60, ty + 54, {
    font: '700 28px InterBold',
    color: COL.blueGreen,
  });
}

// ============================================================================
// ACT 9 (60.00..65.00s) — FINALE: LIGHT PHYSICS SOLVING HUMAN MISTAKES
// ============================================================================
function renderAct9(ctx, sunlitBg, t) {
  const lt = t - 60.00;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 380, 920 - 380);
  ctx.restore();

  drawMaskedText(ctx, 'Not a random choice at all', W * 0.5, 420, norm(lt, 0.12, 0.58), {
    font: 'italic 700 48px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 76,
  });

  // Clean Horizontal Triad of Modern Traffic Lenses
  const cy = 790;
  drawSignalDisc(ctx, W * 0.5 - 230, cy, 88, COL.red, norm(lt, 0.45, 1.05), {
    label: 'STOP',
    glow: 'rgba(220, 38, 38, 0.16)',
  });
  drawSignalDisc(ctx, W * 0.5, cy, 88, COL.amber, norm(lt, 0.70, 1.30), {
    label: 'WARN',
    textColor: COL.ink,
    glow: 'rgba(245, 158, 11, 0.16)',
  });
  drawSignalDisc(ctx, W * 0.5 + 230, cy, 88, COL.blueGreen, norm(lt, 0.95, 1.55), {
    label: 'GO',
    glow: 'rgba(13, 148, 136, 0.16)',
  });

  drawFlatHeroText(ctx, 'LIGHT PHYSICS', W * 0.5, 1040, 82, norm(lt, 1.65, 2.25), {
    color: COL.ink,
  });
  drawRibbonText(ctx, 'solving human mistakes', W * 0.5, 1152, 58, norm(lt, 2.45, 3.05), {
    padX: 30,
    padY: 13,
    tone: 'green',
  });

  drawTight(ctx, 'made by mia', W * 0.5, 1310, {
    font: '600 24px InterSemiBold',
    tracking: 2.2,
    color: COL.inkMute,
    alpha: easeOutCubic(norm(lt, 3.20, 3.80)),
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
  if (t < 7.40) renderAct1(ctx, sunlitBg, t);
  else if (t < 14.00) renderAct2(ctx, sunlitBg, t);
  else if (t < 25.55) renderAct3(ctx, sunlitBg, t);
  else if (t < 32.00) renderAct4(ctx, sunlitBg, t);
  else if (t < 39.10) renderAct5(ctx, nightBg, t);
  else if (t < 43.80) renderAct6(ctx, sunlitBg, t);
  else if (t < 52.20) renderAct7(ctx, sunlitBg, t);
  else if (t < 60.00) renderAct8(ctx, sunlitBg, t);
  else renderAct9(ctx, sunlitBg, t);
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
    const sampleTimes = [2.0, 9.0, 19.0, 27.5, 35.0, 41.5, 47.0, 56.0, 63.0];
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
    { at: 7.40, style: 'slideX' },
    { at: 14.00, style: 'bright' },
    { at: 25.55, style: 'slideY' },
    { at: 32.00, style: 'iris', cy: 960 },
    { at: 39.10, style: 'bright' },
    { at: 43.80, style: 'slideX' },
    { at: 52.20, style: 'slideY' },
    { at: 60.00, style: 'bright' },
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

    if (t > 64.65) {
      ctx.fillStyle = `rgba(250, 251, 253, ${norm(t, 64.65, 65.00) * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }

    const outRaw = ctx.getImageData(0, 0, W, H).data;
    if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
      await waitDrain();
    }

    if ((frameIdx + 1) % 156 === 0 || frameIdx + 1 === TOTAL_FRAMES) {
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
  console.log(`\nDONE Traffic Light Colors Reel -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${TOTAL_FRAMES} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
