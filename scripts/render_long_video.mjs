#!/usr/bin/env node
/**
 * WHY YOUR TO-DO LIST KEEPS GROWING — 16:9 LONG-FORM DOCUMENTARY (1920×1080 @ 24fps)
 * Duration: 465.000s (11,160 frames), synced to all 11 narration scenes.
 *
 * Strict Engineering & Design Standards:
 *   - 100% FLAT 2D EDITORIAL TYPOGRAPHY (NO 3D text, NO star glints on captions)
 *   - ZERO overlapping lines / border crossings (>= 24-40px clearance everywhere)
 *   - True 16:9 horizontal layouts (split-panel, panoramic timelines, dual charts)
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const W = 1920;
const H = 1080;
const FPS = 24;
const TOTAL_FRAMES = 11160; // 465.000s exact

const BENCH_ONLY = process.argv.includes('--bench');
const OUT_ARG_IDX = process.argv.indexOf('--out');
const OUT_MP4 = OUT_ARG_IDX !== -1 ? process.argv[OUT_ARG_IDX + 1] : 'public/assets/made_by_mia_todo_long_16x9.mp4';
const AUDIO_WAV = 'tmp_long/audio_final.wav';

const TIMINGS = JSON.parse(fs.readFileSync('tmp_long/scene_timings.json', 'utf8'));
const S = Object.fromEntries(TIMINGS.scenes.map((s) => [s.scene, s]));

// ============================================================================
// EDITORIAL PALETTE (Warm Archival Paper + Deep Midnight Study + Semantic Accents)
// ============================================================================
const COL = {
  paperTop: '#FAF8F4',
  paperMid: '#F3EFE7',
  paperBot: '#EAE4D9',
  cardLight: '#FFFFFF',
  borderLight: '#DFD8CB',

  nightTop: '#0E131D',
  nightMid: '#131A28',
  nightBot: '#182132',
  cardNight: '#1B2538',
  borderNight: '#2D3A52',

  ink: '#141820',
  slate: '#3C4554',
  inkSoft: '#5A6475',
  inkMute: '#8C95A4',
  white: '#FFFFFF',
  nightText: '#F1F5F9',
  nightSoft: '#94A3B8',

  cobalt: '#2557D6',
  cobaltLight: '#4F7DF3',
  coral: '#D94336',
  coralLight: '#F06356',
  amber: '#C8760A',
  amberLight: '#F59E0B',
  sage: '#0F766E',
  sageLight: '#14B8A6',
};

// ============================================================================
// FONTS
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
// MATH & EASING
// ============================================================================
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, t0, t1) => clamp((t - t0) / Math.max(1e-6, t1 - t0));
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutQuart = (x) => 1 - Math.pow(1 - clamp(x), 4);
const easeInOutCubic = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
const springSettle = (x) => {
  const t = clamp(x);
  if (t === 0 || t === 1) return t;
  return 1 - Math.exp(-8.5 * t) * (Math.cos(6.0 * t) + 0.5 * Math.sin(6.0 * t));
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
// PRE-RENDERED BACKDROPS & STATIC LATTICES
// ============================================================================
function buildPaperBackdrop() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, COL.paperTop);
  g.addColorStop(0.55, COL.paperMid);
  g.addColorStop(1, COL.paperBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(-0.35);
  for (const [y, h, col] of [
    [-460, 220, 'rgba(20, 24, 32, 0.018)'],
    [-120, 260, 'rgba(255, 255, 255, 0.45)'],
    [280, 240, 'rgba(20, 24, 32, 0.016)'],
  ]) {
    const bg = ctx.createLinearGradient(0, y - 90, 0, y + h + 90);
    bg.addColorStop(0, 'rgba(0,0,0,0)');
    bg.addColorStop(0.35, col);
    bg.addColorStop(0.65, col);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(-1400, y - 90, 2800, h + 180);
  }
  ctx.restore();

  const rng = mulberry32(20261213);
  const tile = createCanvas(256, 256);
  const tctx = tile.getContext('2d');
  const td = tctx.createImageData(256, 256);
  for (let i = 0; i < td.data.length; i += 4) {
    const v = 128 + (rng() - 0.5) * 18;
    td.data[i] = v;
    td.data[i + 1] = v;
    td.data[i + 2] = v;
    td.data[i + 3] = 5;
  }
  tctx.putImageData(td, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  return cv;
}

function buildNightBackdrop() {
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, COL.nightTop);
  g.addColorStop(0.55, COL.nightMid);
  g.addColorStop(1, COL.nightBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  return cv;
}

const microGridHalo = (() => {
  const size = 820;
  const step = 48;
  const cv = createCanvas(size, size);
  const gctx = cv.getContext('2d');
  gctx.strokeStyle = 'rgba(20, 24, 32, 0.065)';
  gctx.lineWidth = 1.1;
  gctx.beginPath();
  for (let p = step * 0.5; p < size; p += step) {
    gctx.moveTo(p, 0);
    gctx.lineTo(p, size);
    gctx.moveTo(0, p);
    gctx.lineTo(size, p);
  }
  gctx.stroke();

  gctx.globalCompositeOperation = 'destination-in';
  const rad = gctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.14, size * 0.5, size * 0.5, size * 0.48);
  rad.addColorStop(0, 'rgba(0,0,0,1)');
  rad.addColorStop(0.65, 'rgba(0,0,0,0.35)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.fillStyle = rad;
  gctx.fillRect(0, 0, size, size);
  return cv;
})();

const microGridHaloNight = (() => {
  const size = 820;
  const step = 48;
  const cv = createCanvas(size, size);
  const gctx = cv.getContext('2d');
  gctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  gctx.lineWidth = 1.1;
  gctx.beginPath();
  for (let p = step * 0.5; p < size; p += step) {
    gctx.moveTo(p, 0);
    gctx.lineTo(p, size);
    gctx.moveTo(0, p);
    gctx.lineTo(size, p);
  }
  gctx.stroke();

  gctx.globalCompositeOperation = 'destination-in';
  const rad = gctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.14, size * 0.5, size * 0.5, size * 0.48);
  rad.addColorStop(0, 'rgba(0,0,0,1)');
  rad.addColorStop(0.65, 'rgba(0,0,0,0.35)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  gctx.fillStyle = rad;
  gctx.fillRect(0, 0, size, size);
  return cv;
})();

// Pre-render the 4,000-week grid (100 cols × 40 rows = 4,000 weeks -> 1397×557 px)
const weeksGridSprite = (() => {
  const cols = 100;
  const rows = 40;
  const cell = 11;
  const gap = 3;
  const gw = cols * (cell + gap) - gap;
  const gh = rows * (cell + gap) - gap;
  const cv = createCanvas(gw, gh);
  const gctx = cv.getContext('2d');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const x = c * (cell + gap);
      const y = r * (cell + gap);
      gctx.fillStyle = idx < 1560 ? COL.cobalt : '#E6DFD3';
      gctx.beginPath();
      gctx.roundRect(x, y, cell, cell, 2.5);
      gctx.fill();
    }
  }
  return cv;
})();

// ============================================================================
// FLAT 2D TYPOGRAPHY & CARD PRIMITIVES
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
    tracking = -1.6,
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

function drawMaskedLine(ctx, text, x, y, progress, opts = {}) {
  const p = easeOutQuart(clamp(progress));
  if (p <= 0.005) return;
  const bandH = opts.bandH || 110;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y - bandH * 0.55, W, bandH * 1.1);
  ctx.clip();
  drawTight(ctx, text, x, y, {
    ...opts,
    alpha: (opts.alpha ?? 1) * clamp(p * 1.6),
    dy: (opts.dy ?? 0) + (1 - p) * bandH * 0.55,
  });
  ctx.restore();
}

function drawCard(ctx, x, y, w, h, opts = {}) {
  const {
    radius = 24,
    fill = COL.cardLight,
    border = COL.borderLight,
    borderW = 2,
    alpha = 1,
    onLight = true,
  } = opts;
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);

  ctx.fillStyle = onLight ? 'rgba(20, 24, 32, 0.045)' : 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.roundRect(x, y + 7, w, h, radius);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();

  if (borderW > 0) {
    ctx.strokeStyle = border;
    ctx.lineWidth = borderW;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBadgePill(ctx, text, cx, cy, opts = {}) {
  const {
    font = '700 22px InterBold',
    bg = COL.cobalt,
    fg = COL.white,
    padX = 24,
    h = 44,
    alpha = 1,
    align = 'center',
  } = opts;
  if (alpha <= 0.005) return 0;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  const bw = tw + padX * 2;
  const x0 = align === 'left' ? cx : align === 'right' ? cx - bw : cx - bw * 0.5;
  const y0 = cy - h * 0.5;

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x0, y0, bw, h, h * 0.5);
  ctx.fill();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + bw * 0.5, cy + 1);
  ctx.restore();
  return bw;
}

function drawCheckIcon(ctx, cx, cy, r, checkedProgress, color = COL.sage) {
  ctx.save();
  ctx.strokeStyle = checkedProgress > 0.05 ? color : '#B9B2A4';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  if (checkedProgress > 0.05) {
    const fillP = clamp(checkedProgress * 2);
    ctx.globalAlpha *= fillP;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    const tickP = clamp((checkedProgress - 0.25) / 0.75);
    if (tickP > 0) {
      ctx.strokeStyle = COL.white;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const x1 = cx - r * 0.42;
      const y1 = cy + r * 0.04;
      const x2 = cx - r * 0.08;
      const y2 = cy + r * 0.38;
      const x3 = cx + r * 0.46;
      const y3 = cy - r * 0.34;
      ctx.moveTo(x1, y1);
      if (tickP < 0.45) {
        const u = tickP / 0.45;
        ctx.lineTo(lerp(x1, x2, u), lerp(y1, y2, u));
      } else {
        const u = (tickP - 0.45) / 0.55;
        ctx.lineTo(x2, y2);
        ctx.lineTo(lerp(x2, x3, u), lerp(y2, y3, u));
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawClockIcon(ctx, cx, cy, r, hourDeg, minDeg, color = COL.ink, bg = COL.cardLight) {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r * 0.74), cy + Math.sin(a) * (r * 0.74));
    ctx.lineTo(cx + Math.cos(a) * (r * 0.86), cy + Math.sin(a) * (r * 0.86));
    ctx.stroke();
  }

  const ha = ((hourDeg - 90) * Math.PI) / 180;
  ctx.lineCap = 'round';
  ctx.lineWidth = 4.0;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ha) * (r * 0.48), cy + Math.sin(ha) * (r * 0.48));
  ctx.stroke();

  const ma = ((minDeg - 90) * Math.PI) / 180;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ma) * (r * 0.68), cy + Math.sin(ma) * (r * 0.68));
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCleanArrow(ctx, x1, y1, x2, y2, color = COL.slate, progress = 1, lineW = 3.2) {
  const p = easeOutCubic(clamp(progress));
  if (p <= 0.01) return;
  const cx = lerp(x1, x2, p);
  const cy = lerp(y1, y2, p);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineW;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(cx, cy);
  ctx.stroke();

  if (p > 0.25) {
    const hs = 12 * Math.min(1, p * 1.4);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - hs * Math.cos(angle - 0.45), cy - hs * Math.sin(angle - 0.45));
    ctx.lineTo(cx - hs * Math.cos(angle + 0.45), cy - hs * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawChapterHeader(ctx, chapterNum, label, tScene, sceneDur, onLight = true) {
  const alpha = clamp(tScene * 2.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  const pillBg = onLight ? 'rgba(20, 24, 32, 0.07)' : 'rgba(241, 245, 249, 0.12)';
  const pillFg = onLight ? COL.ink : COL.nightText;
  drawBadgePill(ctx, `${chapterNum}  ·  ${label}`, 120, 64, {
    font: '700 18px InterBold',
    bg: pillBg,
    fg: pillFg,
    padX: 20,
    h: 36,
    align: 'left',
  });

  ctx.fillStyle = onLight ? 'rgba(20, 24, 32, 0.08)' : 'rgba(255, 255, 255, 0.10)';
  ctx.fillRect(120, 26, 1680, 3);
  ctx.fillStyle = onLight ? COL.cobalt : COL.cobaltLight;
  ctx.fillRect(120, 26, 1680 * clamp(tScene / Math.max(1, sceneDur)), 3);
  ctx.restore();
}

// ============================================================================
// SCENE 01 (0.000 -> 35.442s): STRONG KINETIC HOOK — 8 AM (7) -> 9 PM (11?!)
// ============================================================================
function drawScene01(ctx, t, paperBg) {
  ctx.drawImage(paperBg, 0, 0);
  ctx.drawImage(microGridHalo, W * 0.54 - 410, H * 0.5 - 410);

  const l = t - S[1].start;
  const tasks7 = [
    'Reply to client proposal',
    'Finish quarterly report',
    'Buy groceries & milk',
    'Review team presentation',
    'Call dentist for checkup',
    'Organize project folder',
    'Pay utility invoice',
  ];
  const added4 = [
    'Fix urgent calendar clash',
    'Answer 4 follow-up emails',
    'Replace broken kitchen bulb',
    'Prep slides for tomorrow',
  ];

  // Phase A (0..18.5s): Split-screen Hook
  const phaseAOut = l < 17.5 ? 1 : 1 - easeInOutCubic(norm(l, 17.5, 18.6));
  if (phaseAOut > 0.01) {
    ctx.save();
    ctx.globalAlpha = phaseAOut;

    const isEvening = l >= 5.2;
    const clockProg = easeInOutCubic(norm(l, 5.2, 8.2));
    const hourAngle = lerp(240, 270 + 360, clockProg);
    const timeText = clockProg < 0.5 ? '8:00 AM' : '9:00 PM';
    const timeTone = l >= 9.0 ? COL.coral : isEvening ? COL.cobalt : COL.ink;

    drawCard(ctx, 120, 124, 310, 82, { radius: 18, border: l >= 9.0 ? COL.coral : COL.borderLight });
    drawClockIcon(ctx, 170, 165, 24, hourAngle, clockProg * 720, timeTone);
    drawTight(ctx, timeText, 214, 166, {
      font: '800 34px InterExtraBold',
      align: 'left',
      color: timeTone,
      tracking: -0.8,
    });

    if (l < 9.1) {
      drawMaskedLine(ctx, 'YOU MAKE', 120, 320, norm(l, 0.4, 1.3), {
        font: '800 84px InterExtraBold',
        align: 'left',
        color: COL.ink,
      });
      drawMaskedLine(ctx, 'A SIMPLE LIST.', 120, 412, norm(l, 0.7, 1.6), {
        font: '800 84px InterExtraBold',
        align: 'left',
        color: COL.ink,
      });

      const sevenIn = easeOutQuart(norm(l, 1.4, 2.2));
      drawTight(ctx, '7 THINGS', 120, 540, {
        font: '800 66px InterExtraBold',
        align: 'left',
        color: COL.cobalt,
        alpha: sevenIn,
        dy: (1 - sevenIn) * 20,
      });
      drawTight(ctx, 'Clear.  Simple.  Doable.', 120, 622, {
        font: '600 34px InterSemiBold',
        align: 'left',
        color: COL.inkSoft,
        alpha: easeOutCubic(norm(l, 2.4, 3.6)),
      });

      if (l >= 5.8) {
        const doneP = easeOutQuart(norm(l, 6.0, 8.2));
        drawCard(ctx, 120, 710, 560, 130, { radius: 20, border: COL.sage, borderW: 2.5, alpha: doneP });
        drawTight(ctx, '6 OF 7 TICKED OFF', 156, 755, {
          font: '800 36px InterExtraBold',
          align: 'left',
          color: COL.sage,
          alpha: doneP,
        });
        drawTight(ctx, 'Productive day so far...', 156, 804, {
          font: '600 24px InterSemiBold',
          align: 'left',
          color: COL.inkSoft,
          alpha: doneP,
        });
      }
    } else {
      const flipP = springSettle(norm(l, 9.2, 10.1));
      drawBadgePill(ctx, 'WAIT A MINUTE', 120, 268, {
        bg: COL.coral,
        fg: COL.white,
        align: 'left',
        alpha: clamp(flipP * 2),
      });
      drawMaskedLine(ctx, 'SO WHY DOES', 120, 365, norm(l, 9.3, 10.0), {
        font: '800 76px InterExtraBold',
        align: 'left',
        color: COL.ink,
      });
      drawMaskedLine(ctx, 'THE LIST NOW', 120, 452, norm(l, 9.6, 10.3), {
        font: '800 76px InterExtraBold',
        align: 'left',
        color: COL.ink,
      });

      const numScale = lerp(0.75, 1.0, flipP);
      drawTight(ctx, 'HAVE 11 ?', 120, 570, {
        font: '800 108px InterExtraBold',
        align: 'left',
        color: COL.coral,
        alpha: clamp(flipP * 1.5),
        scale: numScale,
      });

      const subP = easeOutCubic(norm(l, 12.0, 14.2));
      drawCard(ctx, 120, 700, 680, 160, { radius: 22, fill: COL.white, border: COL.borderLight, alpha: subP });
      drawTight(ctx, "You didn't waste the day.", 158, 754, {
        font: '700 32px InterBold',
        align: 'left',
        color: COL.ink,
        alpha: subP,
      });
      drawTight(ctx, 'You worked — and somehow it grew.', 158, 808, {
        font: '600 28px InterSemiBold',
        align: 'left',
        color: COL.coral,
        alpha: subP,
      });
    }

    // Right To-Do Card (x=960..1800, y=92..988)
    const cardIn = easeOutQuart(norm(l, 0.8, 1.8));
    const cardW = 840;
    const cardX = 960;
    const cardY = 92;
    const curH = lerp(640, 896, easeOutQuart(norm(l, 9.3, 10.6)));
    drawCard(ctx, cardX, cardY, cardW, curH, {
      radius: 28,
      border: l >= 9.3 ? COL.coral : COL.borderLight,
      borderW: l >= 9.3 ? 2.5 : 2,
      alpha: cardIn,
    });

    const countShown = l < 9.3 ? 7 : Math.round(lerp(7, 11, easeOutCubic(norm(l, 9.3, 10.8))));
    drawTight(ctx, "TODAY'S TASKS", cardX + 44, cardY + 52, {
      font: '800 24px InterExtraBold',
      align: 'left',
      tracking: 1.5,
      color: COL.inkMute,
      alpha: cardIn,
    });
    drawBadgePill(ctx, `${countShown} ITEMS`, cardX + cardW - 44, cardY + 52, {
      bg: l >= 9.3 ? COL.coral : COL.cobalt,
      fg: COL.white,
      align: 'right',
      alpha: cardIn,
    });

    ctx.save();
    ctx.globalAlpha = cardIn;
    ctx.strokeStyle = '#ECE6DA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + 44, cardY + 92);
    ctx.lineTo(cardX + cardW - 44, cardY + 92);
    ctx.stroke();
    ctx.restore();

    const rowStart = cardY + 132;
    const rowStep = l >= 9.3 ? 66 : 70;
    for (let i = 0; i < 7; i++) {
      const itemIn = easeOutQuart(norm(l, 1.3 + i * 0.16, 2.0 + i * 0.16));
      if (itemIn <= 0.01) continue;
      const ry = rowStart + i * rowStep;
      const tickP = i < 6 ? easeOutQuart(norm(l, 6.0 + i * 0.36, 6.5 + i * 0.36)) : 0;

      ctx.save();
      ctx.globalAlpha = cardIn * itemIn;
      drawCheckIcon(ctx, cardX + 64, ry, 14, tickP, COL.sage);

      const taskLabel = `${i + 1}.  ${tasks7[i]}`;
      const textCol = tickP > 0.5 ? COL.inkMute : COL.ink;
      const drawnW = drawTight(ctx, taskLabel, cardX + 102, ry + 1, {
        font: '600 26px InterSemiBold',
        align: 'left',
        color: textCol,
        tracking: -0.3,
      });

      if (tickP > 0.2) {
        const tw = drawnW * clamp((tickP - 0.2) / 0.8);
        ctx.strokeStyle = COL.inkMute;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cardX + 102, ry + 1);
        ctx.lineTo(cardX + 102 + tw, ry + 1);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (l >= 9.4) {
      for (let j = 0; j < 4; j++) {
        const addIn = springSettle(norm(l, 9.45 + j * 0.32, 10.25 + j * 0.32));
        if (addIn <= 0.01) continue;
        const ry = rowStart + (7 + j) * rowStep;
        ctx.save();
        ctx.globalAlpha = clamp(addIn);
        ctx.fillStyle = 'rgba(217, 67, 54, 0.08)';
        ctx.beginPath();
        ctx.roundRect(cardX + 36, ry - 25, cardW - 72, 50, 12);
        ctx.fill();

        drawCheckIcon(ctx, cardX + 64, ry, 14, 0, COL.coral);
        drawTight(ctx, `${8 + j}.  ${added4[j]}`, cardX + 102, ry + 1, {
          font: '700 26px InterBold',
          align: 'left',
          color: COL.coral,
          tracking: -0.3,
          dx: (1 - clamp(addIn)) * 28,
        });
        drawBadgePill(ctx, '+ NEW', cardX + cardW - 56, ry, {
          font: '700 15px InterBold',
          bg: COL.coral,
          fg: COL.white,
          padX: 14,
          h: 28,
          align: 'right',
        });
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Phase B (18.2..35.44s): 3 Hidden Forces + Sleep Lab Preview
  if (l >= 18.0) {
    const phIn = easeOutQuart(norm(l, 18.0, 19.0));
    ctx.save();
    ctx.globalAlpha = phIn;

    drawBadgePill(ctx, "IT'S NOT A YOU PROBLEM", W * 0.5, 118, {
      bg: COL.ink,
      fg: COL.white,
      alpha: phIn,
    });
    drawMaskedLine(ctx, '3 HIDDEN FORCES GROW YOUR LIST', W * 0.5, 206, norm(l, 18.6, 19.8), {
      font: '800 64px InterExtraBold',
      color: COL.ink,
    });

    const forces = [
      {
        num: 'FORCE 01',
        title: 'THE OPEN LOOP',
        sub: 'Unfinished tasks keep pulling your brain back',
        accent: COL.cobalt,
        delay: 19.6,
      },
      {
        num: 'FORCE 02',
        title: 'THE EFFICIENCY TRAP',
        sub: 'Faster tools speed up expectations to match',
        accent: COL.amber,
        delay: 20.3,
      },
      {
        num: 'FORCE 03',
        title: 'THE LIST ITSELF',
        sub: 'The strangest force — a record of everything noticed',
        accent: COL.coral,
        delay: 21.0,
      },
    ];

    const cw = 528;
    const ch = 350;
    const cy = 296;
    for (let i = 0; i < 3; i++) {
      const f = forces[i];
      const cx = 120 + i * (cw + 48);
      const cIn = springSettle(norm(l, f.delay, f.delay + 0.9));
      const isHighlight3 = i === 2 && l >= 22.8;
      const lift = isHighlight3 ? -12 * easeOutQuart(norm(l, 22.8, 24.0)) : 0;

      ctx.save();
      ctx.globalAlpha = clamp(cIn);
      drawCard(ctx, cx, cy + lift, cw, ch, {
        radius: 26,
        border: isHighlight3 ? f.accent : COL.borderLight,
        borderW: isHighlight3 ? 3 : 2,
      });

      drawBadgePill(ctx, f.num, cx + 40, cy + lift + 56, {
        bg: f.accent,
        fg: COL.white,
        align: 'left',
        font: '800 18px InterExtraBold',
        h: 36,
      });

      drawTight(ctx, f.title, cx + 40, cy + lift + 148, {
        font: '800 36px InterExtraBold',
        align: 'left',
        color: COL.ink,
        tracking: -0.8,
      });

      const words = f.sub.split(' ');
      let line1 = '';
      let line2 = '';
      for (const w of words) {
        if ((line1 + ' ' + w).trim().length <= 26) line1 = (line1 + ' ' + w).trim();
        else line2 = (line2 + ' ' + w).trim();
      }
      drawTight(ctx, line1, cx + 40, cy + lift + 225, {
        font: '500 25px InterRegular',
        align: 'left',
        color: COL.inkSoft,
        tracking: -0.2,
      });
      drawTight(ctx, line2, cx + 40, cy + lift + 262, {
        font: '500 25px InterRegular',
        align: 'left',
        color: COL.inkSoft,
        tracking: -0.2,
      });
      ctx.restore();
    }

    if (l >= 26.2) {
      const slIn = easeOutQuart(norm(l, 26.3, 27.6));
      const bx = 120;
      const by = 710;
      const bw = 1680;
      const bh = 250;
      drawCard(ctx, bx, by, bw, bh, {
        radius: 26,
        fill: COL.nightTop,
        border: COL.cobaltLight,
        borderW: 2,
        alpha: slIn,
        onLight: false,
      });

      drawCard(ctx, bx + 44, by + 49, 152, 152, {
        radius: 24,
        fill: 'rgba(79, 125, 243, 0.16)',
        border: 'rgba(79, 125, 243, 0.35)',
        borderW: 1.5,
        alpha: slIn,
        onLight: false,
      });
      ctx.save();
      ctx.globalAlpha = slIn;
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(bx + 120, by + 125, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141D31';
      ctx.beginPath();
      ctx.arc(bx + 135, by + 114, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawBadgePill(ctx, 'COMING AT THE END  ·  SLEEP LAB TESTED', bx + 236, by + 68, {
        bg: COL.sage,
        fg: COL.white,
        align: 'left',
        font: '700 18px InterBold',
        h: 34,
        alpha: slIn,
      });
      drawTight(ctx, 'One 5-minute thing before bed', bx + 236, by + 132, {
        font: '800 44px InterExtraBold',
        align: 'left',
        color: COL.white,
        alpha: slIn,
      });
      drawTight(ctx, 'that makes an unfinished list feel noticeably lighter.', bx + 236, by + 188, {
        font: '500 28px InterRegular',
        align: 'left',
        color: COL.nightSoft,
        alpha: slIn,
      });
    }
    ctx.restore();
  }
}

// ============================================================================
// SCENE 02 (35.442 -> 60.442s): STORY SETUP -> BERLIN 100 YEARS AGO
// ============================================================================
function drawScene02(ctx, t, paperBg) {
  ctx.drawImage(paperBg, 0, 0);
  const l = t - S[2].start;
  drawChapterHeader(ctx, 'CHAPTER 01', 'THE SETUP', l, S[2].dur, true);

  if (l < 11.2) {
    const outA = l < 9.8 ? 1 : 1 - easeInOutCubic(norm(l, 9.8, 11.0));
    ctx.save();
    ctx.globalAlpha = outA;

    drawMaskedLine(ctx, 'NO MATTER WHO YOU ARE', 120, 165, norm(l, 0.0, 0.9), {
      font: '800 54px InterExtraBold',
      align: 'left',
    });

    const roles = ['STUDENT', 'FREELANCER', 'SMALL BUSINESS', 'RUNNING A HOME'];
    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const rx = 120 + col * 365;
      const ry = 250 + row * 195;
      const rIn = springSettle(norm(l, 0.15 + i * 0.75, 0.9 + i * 0.75));
      drawCard(ctx, rx, ry, 340, 165, { radius: 22, border: COL.borderLight, alpha: rIn });
      drawBadgePill(ctx, `0${i + 1}`, rx + 30, ry + 48, {
        bg: 'rgba(37, 87, 214, 0.12)',
        fg: COL.cobalt,
        align: 'left',
        h: 34,
        padX: 16,
        alpha: rIn,
      });
      drawTight(ctx, roles[i], rx + 30, ry + 114, {
        font: '800 28px InterExtraBold',
        align: 'left',
        color: COL.ink,
        alpha: rIn,
      });
    }

    const loopIn = easeOutQuart(norm(l, 5.2, 6.4));
    drawCard(ctx, 900, 250, 900, 560, { radius: 28, border: COL.borderLight, alpha: loopIn });
    drawTight(ctx, 'THE DAILY MULTIPLICATION', 1350, 310, {
      font: '800 24px InterExtraBold',
      color: COL.inkMute,
      tracking: 1.5,
      alpha: loopIn,
    });

    drawCard(ctx, 960, 460, 260, 130, { radius: 20, fill: '#ECFDF5', border: COL.sage, borderW: 2.5, alpha: loopIn });
    drawCheckIcon(ctx, 1006, 525, 16, 1, COL.sage);
    drawTight(ctx, '1 DONE', 1038, 525, {
      font: '800 32px InterExtraBold',
      align: 'left',
      color: COL.sage,
      alpha: loopIn,
    });

    const targets = ['TASK +1', 'TASK +2', 'TASK +3'];
    for (let j = 0; j < 3; j++) {
      const ty = 375 + j * 130;
      const tIn = springSettle(norm(l, 7.2 + j * 0.4, 8.1 + j * 0.4));
      drawCleanArrow(ctx, 1244, 525, 1378, ty + 48, COL.coral, tIn, 3.2);
      drawCard(ctx, 1400, ty, 330, 96, { radius: 18, fill: '#FEF2F2', border: COL.coral, borderW: 2, alpha: tIn });
      drawTight(ctx, targets[j], 1565, ty + 48, {
        font: '800 30px InterExtraBold',
        color: COL.coral,
        alpha: tIn,
      });
    }
    ctx.restore();
  }

  if (l >= 10.4) {
    const bIn = easeOutQuart(norm(l, 10.4, 11.4));
    ctx.save();
    ctx.globalAlpha = bIn;

    const slogans = ['GET FASTER', 'GET ORGANIZED', 'BETTER APP'];
    const strikeP = easeOutQuart(norm(l, 15.2, 16.4));
    for (let i = 0; i < 3; i++) {
      const bx = 120 + i * 576;
      const sIn = springSettle(norm(l, 10.6 + i * 1.1, 11.4 + i * 1.1));
      drawCard(ctx, bx, 155, 528, 130, {
        radius: 22,
        border: strikeP > 0.2 ? COL.coral : COL.borderLight,
        alpha: sIn * (1 - strikeP * 0.35),
      });
      drawTight(ctx, slogans[i], bx + 264, 220, {
        font: '800 34px InterExtraBold',
        color: strikeP > 0.2 ? COL.inkMute : COL.ink,
        alpha: sIn,
      });
      if (strikeP > 0.05) {
        ctx.strokeStyle = COL.coral;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx + 64, 220);
        ctx.lineTo(bx + 64 + 400 * strikeP, 220);
        ctx.stroke();
      }
    }

    if (l >= 15.3) {
      drawMaskedLine(ctx, 'WHAT IF SPEED IS PART OF THE PROBLEM?', W * 0.5, 385, norm(l, 15.4, 16.8), {
        font: '800 58px InterExtraBold',
        color: COL.coral,
      });
    }

    if (l >= 18.2) {
      const berlinIn = easeOutQuart(norm(l, 18.3, 19.6));
      drawCard(ctx, 120, 480, 1680, 440, {
        radius: 28,
        fill: '#F7F1E5',
        border: COL.amber,
        borderW: 2.5,
        alpha: berlinIn,
      });

      drawBadgePill(ctx, '1920s  ·  ~100 YEARS AGO', 180, 560, {
        bg: COL.amber,
        fg: COL.white,
        align: 'left',
        alpha: berlinIn,
      });
      drawTight(ctx, 'A CAFE IN BERLIN', 180, 670, {
        font: '800 72px InterExtraBold',
        align: 'left',
        color: COL.ink,
        alpha: berlinIn,
      });
      drawTight(ctx, 'To understand your list, let’s start inside your head.', 180, 765, {
        font: '400 38px SerifItalic',
        align: 'left',
        color: COL.slate,
        alpha: berlinIn,
      });

      const cx = 1520;
      const cy = 700;
      ctx.save();
      ctx.globalAlpha = berlinIn;
      ctx.strokeStyle = COL.amber;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 120, cy + 75);
      ctx.lineTo(cx + 120, cy + 75);
      ctx.stroke();
      ctx.fillStyle = COL.white;
      ctx.beginPath();
      ctx.roundRect(cx - 75, cy - 35, 150, 102, [8, 8, 52, 52]);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 75, cy + 12, 28, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      for (let s = -1; s <= 1; s++) {
        const wave = Math.sin(l * 2.5 + s) * 8;
        ctx.strokeStyle = 'rgba(200, 118, 10, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx + s * 32, cy - 55);
        ctx.quadraticCurveTo(cx + s * 32 + wave, cy - 85, cx + s * 32 - wave, cy - 115);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

// ============================================================================
// SCENE 03 (60.442 -> 101.550s): THE WAITER & ZEIGARNIK EFFECT
// ============================================================================
function drawScene03(ctx, t, paperBg) {
  ctx.drawImage(paperBg, 0, 0);
  const l = t - S[3].start;
  drawChapterHeader(ctx, 'FORCE 01  ·  ORIGINS', 'THE BERLIN WAITER & ZEIGARNIK', l, S[3].dur, true);

  if (l < 19.2) {
    const outA = l < 17.8 ? 1 : 1 - easeInOutCubic(norm(l, 17.8, 19.0));
    ctx.save();
    ctx.globalAlpha = outA;

    drawMaskedLine(ctx, 'KURT LEWIN', 120, 180, norm(l, 0.2, 1.0), {
      font: '800 68px InterExtraBold',
      align: 'left',
    });
    drawTight(ctx, 'Noticed something odd about a waiter.', 120, 255, {
      font: '500 32px InterRegular',
      align: 'left',
      color: COL.inkSoft,
      alpha: easeOutCubic(norm(l, 1.5, 2.8)),
    });

    const billPaid = l >= 11.2;
    drawCard(ctx, 120, 330, 680, 230, {
      radius: 24,
      border: billPaid ? COL.coral : COL.amber,
      borderW: 2.5,
      alpha: easeOutQuart(norm(l, 4.0, 5.2)),
    });
    drawBadgePill(ctx, billPaid ? 'BILL PAID' : 'BEFORE PAYMENT', 164, 392, {
      bg: billPaid ? COL.coral : COL.amber,
      fg: COL.white,
      align: 'left',
      alpha: easeOutQuart(norm(l, 4.0, 5.2)),
    });
    drawTight(ctx, billPaid ? 'Memory instantly wiped.' : 'Remembered huge messy orders', 164, 466, {
      font: '800 36px InterExtraBold',
      align: 'left',
      color: COL.ink,
    });
    drawTight(ctx, billPaid ? "Couldn't recall a single item." : 'without writing a single word down.', 164, 518, {
      font: '500 26px InterRegular',
      align: 'left',
      color: COL.inkSoft,
    });

    const ledIn = easeOutQuart(norm(l, 5.2, 6.2));
    drawCard(ctx, 880, 165, 920, 760, { radius: 28, border: COL.borderLight, alpha: ledIn });
    drawTight(ctx, "WAITER'S MENTAL LEDGER", 928, 224, {
      font: '800 22px InterExtraBold',
      align: 'left',
      tracking: 1.5,
      color: COL.inkMute,
      alpha: ledIn,
    });
    drawBadgePill(ctx, billPaid ? 'PAID · CLEARED' : 'OPEN TAB · 100% RECALL', 1752, 224, {
      bg: billPaid ? COL.sage : COL.amber,
      fg: COL.white,
      align: 'right',
      alpha: ledIn,
    });

    const orders = [
      'Table 2 · 2× Espresso, Apple Strudel, Sparkling Water',
      'Table 4 · Wiener Schnitzel, Potato Salad, Dark Beer',
      'Table 7 · Black Coffee, Rye Toast, Soft Boiled Egg',
      'Table 9 · Beef Goulash, Red Wine, Extra Napkins',
      'Table 12 · 3× Tea with Lemon, Pretzel, Check Split',
    ];
    const eraseP = easeOutQuart(norm(l, 12.0, 13.8));
    for (let i = 0; i < orders.length; i++) {
      const oIn = springSettle(norm(l, 5.6 + i * 0.65, 6.4 + i * 0.65));
      const oy = 310 + i * 112;
      const itemAlpha = ledIn * clamp(oIn) * (1 - eraseP);
      drawCard(ctx, 928, oy, 824, 86, {
        radius: 16,
        fill: billPaid ? '#F5F2EC' : '#FFFBEB',
        border: billPaid ? '#E2DCD0' : '#FDE68A',
        borderW: 1.8,
        alpha: itemAlpha,
      });
      drawTight(ctx, orders[i], 964, oy + 43, {
        font: '600 24px InterSemiBold',
        align: 'left',
        color: COL.ink,
        alpha: itemAlpha,
      });
    }

    if (eraseP > 0.2) {
      drawBadgePill(ctx, 'GONE.', 1340, 560, {
        font: '800 56px InterExtraBold',
        bg: COL.coral,
        fg: COL.white,
        padX: 48,
        h: 100,
        alpha: clamp((eraseP - 0.2) * 1.5),
      });
    }
    ctx.restore();
  }

  if (l >= 18.8) {
    const bIn = easeOutQuart(norm(l, 18.8, 19.8));
    ctx.save();
    ctx.globalAlpha = bIn;

    drawMaskedLine(ctx, 'BLUMA ZEIGARNIK', 120, 165, norm(l, 19.0, 20.0), {
      font: '800 60px InterExtraBold',
      align: 'left',
    });
    drawTight(ctx, 'Interrupted tasks halfway — tested what stayed remembered.', 120, 228, {
      font: '500 28px InterRegular',
      align: 'left',
      color: COL.inkSoft,
    });

    drawCard(ctx, 120, 295, 760, 600, { radius: 26, border: COL.borderLight });
    drawTight(ctx, 'RECALL COMPARISON', 168, 355, {
      font: '800 22px InterExtraBold',
      align: 'left',
      color: COL.inkMute,
      tracking: 1.4,
    });

    const bar1P = easeOutQuart(norm(l, 22.0, 24.0));
    const bar2P = easeOutQuart(norm(l, 23.0, 25.5));
    drawTight(ctx, 'COMPLETED TASKS', 168, 435, { font: '700 24px InterBold', align: 'left', color: COL.inkSoft });
    ctx.fillStyle = '#E6DFD3';
    ctx.beginPath();
    ctx.roundRect(168, 468, 660, 58, 14);
    ctx.fill();
    ctx.fillStyle = COL.inkMute;
    ctx.beginPath();
    ctx.roundRect(168, 468, 660 * 0.42 * bar1P, 58, 14);
    ctx.fill();

    drawTight(ctx, 'STOPPED HALFWAY', 168, 590, { font: '700 24px InterBold', align: 'left', color: COL.cobalt });
    ctx.fillStyle = '#E6DFD3';
    ctx.beginPath();
    ctx.roundRect(168, 622, 660, 58, 14);
    ctx.fill();
    ctx.fillStyle = COL.cobalt;
    ctx.beginPath();
    ctx.roundRect(168, 622, 660 * 0.86 * bar2P, 58, 14);
    ctx.fill();

    drawBadgePill(ctx, 'ZEIGARNIK EFFECT', 168, 785, {
      bg: COL.cobalt,
      fg: COL.white,
      align: 'left',
      font: '800 28px InterExtraBold',
      h: 58,
      alpha: easeOutQuart(norm(l, 26.5, 28.0)),
    });

    const brIn = easeOutQuart(norm(l, 29.5, 31.2));
    drawCard(ctx, 940, 295, 860, 600, { radius: 26, border: COL.borderLight, alpha: brIn });

    ctx.save();
    ctx.globalAlpha = bIn * brIn;
    ctx.fillStyle = '#EFEAE0';
    ctx.beginPath();
    ctx.roundRect(942, 297, 856, 78, [24, 24, 0, 0]);
    ctx.fill();

    for (let k = 0; k < 6; k++) {
      const tx = 964 + k * 134;
      const tabPop = springSettle(norm(l, 31.0 + k * 0.35, 32.0 + k * 0.35));
      const isLast = k === 5;
      ctx.fillStyle = isLast ? COL.coral : COL.white;
      ctx.beginPath();
      ctx.roundRect(tx, 312 + (1 - clamp(tabPop)) * 18, 124, 54, [12, 12, 0, 0]);
      ctx.fill();
      drawTight(ctx, `TAB ${k + 1}`, tx + 62, 340 + (1 - clamp(tabPop)) * 18, {
        font: '700 18px InterBold',
        color: isLast ? COL.white : COL.inkSoft,
      });
    }

    drawTight(ctx, 'AN UNFINISHED TASK', 1370, 500, {
      font: '800 44px InterExtraBold',
      color: COL.ink,
      alpha: easeOutCubic(norm(l, 31.5, 33.0)),
    });
    drawTight(ctx, "like an open browser tab you can't close.", 1370, 566, {
      font: '400 32px SerifItalic',
      color: COL.cobalt,
      alpha: easeOutCubic(norm(l, 33.2, 35.0)),
    });

    if (l >= 37.5) {
      drawBadgePill(ctx, "HERE'S THE PART MOST PEOPLE SKIP →", 1370, 740, {
        bg: COL.coral,
        fg: COL.white,
        font: '800 24px InterExtraBold',
        h: 56,
        alpha: springSettle(norm(l, 37.8, 39.2)),
      });
    }
    ctx.restore();
    ctx.restore();
  }
}

// ============================================================================
// SCENE 04 (101.550 -> 153.716s): 2025 META-ANALYSIS TWIST — OVSIANKINA (DARK)
// ============================================================================
function drawScene04(ctx, t, _paperBg, nightBg) {
  ctx.drawImage(nightBg, 0, 0);
  ctx.drawImage(microGridHaloNight, W * 0.5 - 410, H * 0.5 - 410);
  const l = t - S[4].start;
  drawChapterHeader(ctx, 'THE 2025 TWIST', 'ZEIGARNIK vs OVSIANKINA', l, S[4].dur, false);

  if (l < 27.5) {
    const outA = l < 26.2 ? 1 : 1 - easeInOutCubic(norm(l, 26.2, 27.4));
    ctx.save();
    ctx.globalAlpha = outA;

    drawBadgePill(ctx, '2025 META-ANALYSIS · DECADES OF STUDIES', 120, 175, {
      bg: 'rgba(79, 125, 243, 0.22)',
      fg: '#93C5FD',
      align: 'left',
    });

    drawMaskedLine(ctx, 'THE MEMORY PART', 120, 275, norm(l, 3.8, 4.9), {
      font: '800 68px InterExtraBold',
      align: 'left',
      color: COL.nightText,
    });
    drawMaskedLine(ctx, "MOSTLY DIDN'T HOLD UP.", 120, 358, norm(l, 6.2, 7.3), {
      font: '800 68px InterExtraBold',
      align: 'left',
      color: COL.coralLight,
    });

    if (l >= 16.5) {
      const ovIn = easeOutQuart(norm(l, 16.5, 18.0));
      drawCard(ctx, 120, 455, 760, 420, {
        radius: 26,
        fill: COL.cardNight,
        border: COL.coralLight,
        borderW: 2,
        alpha: ovIn,
        onLight: false,
      });
      drawBadgePill(ctx, 'OVSIANKINA EFFECT', 168, 520, {
        bg: COL.coral,
        fg: COL.white,
        align: 'left',
        alpha: ovIn,
      });
      drawTight(ctx, 'Not a better memory.', 168, 610, {
        font: '700 38px InterBold',
        align: 'left',
        color: COL.nightSoft,
        alpha: ovIn,
      });
      drawTight(ctx, 'An itch to close the loop.', 168, 678, {
        font: '800 48px InterExtraBold',
        align: 'left',
        color: COL.white,
        alpha: easeOutQuart(norm(l, 20.5, 22.5)),
      });
      drawTight(ctx, 'A magnetic pull back to unfinished work.', 168, 760, {
        font: '400 30px SerifItalic',
        align: 'left',
        color: '#FCA5A5',
        alpha: easeOutQuart(norm(l, 22.0, 24.0)),
      });
    }

    const ringIn = easeOutQuart(norm(l, 9.2, 10.6));
    const ringVal = easeOutQuart(norm(l, 11.2, 15.2));
    const rx = 1380;
    const ry = 540;
    const rR = 230;
    drawCard(ctx, 960, 175, 840, 700, {
      radius: 28,
      fill: COL.cardNight,
      border: COL.borderNight,
      alpha: ringIn,
      onLight: false,
    });

    ctx.save();
    ctx.globalAlpha = outA * ringIn;
    ctx.strokeStyle = '#2A364F';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(rx, ry - 20, rR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = COL.coralLight;
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(rx, ry - 20, rR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.67 * ringVal);
    ctx.stroke();

    drawTight(ctx, ringVal > 0.6 ? '2 / 3' : `${Math.round(ringVal * 67)}%`, rx, ry - 36, {
      font: '800 96px InterExtraBold',
      color: COL.white,
    });
    drawTight(ctx, 'RETURNED TO INTERRUPTED TASK', rx, ry + 56, {
      font: '700 22px InterBold',
      color: COL.nightSoft,
      tracking: 1.0,
    });
    drawTight(ctx, 'WHEN GIVEN THE CHANCE', rx, ry + 88, {
      font: '600 20px InterSemiBold',
      color: COL.coralLight,
      tracking: 1.0,
    });
    ctx.restore();
    ctx.restore();
  }

  if (l >= 27.0) {
    const bIn = easeOutQuart(norm(l, 27.0, 28.0));
    const planActive = l >= 38.0;
    const planFade = easeOutQuart(norm(l, 38.8, 43.0));

    ctx.save();
    ctx.globalAlpha = bIn;

    drawMaskedLine(
      ctx,
      planActive ? 'MAKE A SPECIFIC PLAN.' : 'THE COST OF THAT ITCH',
      120,
      175,
      norm(l, 27.2, 28.4),
      {
        font: '800 62px InterExtraBold',
        align: 'left',
        color: planActive ? COL.sageLight : COL.white,
      }
    );

    drawCard(ctx, 120, 275, 800, 620, {
      radius: 26,
      fill: COL.cardNight,
      border: planActive ? COL.sageLight : COL.borderNight,
      borderW: 2.2,
      onLight: false,
    });

    drawTight(ctx, 'CURRENT TASK PERFORMANCE', 168, 340, {
      font: '800 22px InterExtraBold',
      align: 'left',
      color: COL.nightSoft,
      tracking: 1.3,
    });

    const drag = easeOutCubic(norm(l, 30.0, 35.0));
    const perfLevel = lerp(0.92 - 0.44 * drag, 0.94, planFade);
    ctx.fillStyle = '#253147';
    ctx.beginPath();
    ctx.roundRect(168, 400, 704, 54, 14);
    ctx.fill();
    ctx.fillStyle = planFade > 0.4 ? COL.sageLight : COL.coralLight;
    ctx.beginPath();
    ctx.roundRect(168, 400, 704 * perfLevel, 54, 14);
    ctx.fill();

    drawTight(ctx, planFade > 0.4 ? 'FOCUS RESTORED' : 'DRAGGED DOWN BY UNFINISHED GOAL', 168, 492, {
      font: '700 24px InterBold',
      align: 'left',
      color: planFade > 0.4 ? COL.sageLight : COL.coralLight,
    });

    if (l >= 37.5) {
      const pCard = springSettle(norm(l, 38.0, 39.5));
      drawCard(ctx, 168, 560, 704, 280, {
        radius: 22,
        fill: '#132A2E',
        border: COL.sageLight,
        borderW: 2,
        alpha: clamp(pCard),
        onLight: false,
      });
      drawBadgePill(ctx, 'WHEN  +  HOW', 208, 620, {
        bg: COL.sageLight,
        fg: COL.nightTop,
        align: 'left',
        alpha: clamp(pCard),
      });
      drawTight(ctx, '“Thursday 9:30 AM — Draft outline.”', 208, 700, {
        font: '700 34px InterBold',
        align: 'left',
        color: COL.white,
        alpha: clamp(pCard),
      });
      drawTight(ctx, "Didn't finish — just decided. Thoughts faded.", 208, 772, {
        font: '400 28px SerifItalic',
        align: 'left',
        color: '#99F6E4',
        alpha: clamp(pCard),
      });
    }

    const thoughts = [
      'Did I reply to that email?',
      'Still need to fix the invoice',
      'What about Tuesday’s presentation?',
      'Unfinished report chapter 3',
    ];
    for (let i = 0; i < 4; i++) {
      const thIn = springSettle(norm(l, 28.4 + i * 1.1, 29.6 + i * 1.1));
      const drift = Math.sin(l * 1.6 + i * 1.4) * 10;
      const thAlpha = clamp(thIn) * (1 - planFade);
      const ty = 280 + i * 158 + drift;
      drawCard(ctx, 980, ty, 820, 126, {
        radius: 22,
        fill: '#231D2B',
        border: COL.coralLight,
        borderW: 1.8,
        alpha: thAlpha,
        onLight: false,
      });
      drawBadgePill(ctx, 'OPEN LOOP', 1020, ty + 63, {
        bg: COL.coral,
        fg: COL.white,
        align: 'left',
        font: '700 16px InterBold',
        h: 34,
        alpha: thAlpha,
      });
      drawTight(ctx, thoughts[i], 1190, ty + 64, {
        font: '700 28px InterBold',
        align: 'left',
        color: COL.white,
        alpha: thAlpha,
      });
    }

    if (planFade > 0.55) {
      drawBadgePill(ctx, 'KEEP THIS IN MIND — WE’LL NEED IT LATER', 1390, 580, {
        bg: COL.cobalt,
        fg: COL.white,
        font: '800 24px InterExtraBold',
        h: 58,
        alpha: clamp((planFade - 0.55) * 2.2),
      });
    }
    ctx.restore();
  }
}

// ============================================================================
// SCENE 05 (153.716 -> 166.197s): THE BRIDGE — 11 TUGS -> FORCE #2
// ============================================================================
function drawScene05(ctx, t, paperBg) {
  ctx.drawImage(paperBg, 0, 0);
  const l = t - S[5].start;
  drawChapterHeader(ctx, 'THE CONNECTION', '11 LINES = 11 TUGS', l, S[5].dur, true);

  const cIn = easeOutQuart(norm(l, 0.1, 1.0));
  drawCard(ctx, 120, 145, 920, 825, { radius: 28, border: COL.coral, borderW: 2.2, alpha: cIn });
  drawTight(ctx, 'YOUR 11-ITEM LIST', 168, 200, {
    font: '800 24px InterExtraBold',
    align: 'left',
    color: COL.inkMute,
    tracking: 1.4,
    alpha: cIn,
  });

  for (let i = 0; i < 11; i++) {
    const rowIn = easeOutQuart(norm(l, 0.3 + i * 0.12, 1.0 + i * 0.12));
    const ry = 258 + i * 62;
    const pulse = 0.5 + 0.5 * Math.sin(l * 5.0 - i * 0.6);
    ctx.save();
    ctx.globalAlpha = cIn * rowIn;
    ctx.fillStyle = `rgba(217, 67, 54, ${0.05 + 0.08 * pulse})`;
    ctx.beginPath();
    ctx.roundRect(160, ry - 22, 840, 44, 10);
    ctx.fill();

    drawCheckIcon(ctx, 190, ry, 11, 0, COL.coral);
    drawTight(ctx, `Unfinished task #${i + 1}`, 224, ry + 1, {
      font: '600 22px InterSemiBold',
      align: 'left',
      color: COL.ink,
    });
    drawBadgePill(ctx, 'TUG', 974, ry, {
      font: '800 14px InterExtraBold',
      bg: COL.coral,
      fg: COL.white,
      padX: 14,
      h: 26,
      align: 'right',
      alpha: 0.6 + 0.4 * pulse,
    });
    ctx.restore();
  }

  drawMaskedLine(ctx, '11 LINES.', 1120, 310, norm(l, 3.8, 4.7), {
    font: '800 80px InterExtraBold',
    align: 'left',
    color: COL.ink,
  });
  drawMaskedLine(ctx, '11 LITTLE TUGS', 1120, 404, norm(l, 4.4, 5.4), {
    font: '800 72px InterExtraBold',
    align: 'left',
    color: COL.coral,
  });
  drawTight(ctx, 'on your attention, all day.', 1120, 488, {
    font: '400 38px SerifItalic',
    align: 'left',
    color: COL.inkSoft,
    alpha: easeOutCubic(norm(l, 5.2, 6.4)),
  });

  if (l >= 7.8) {
    const f2 = springSettle(norm(l, 8.0, 9.2));
    drawCard(ctx, 1120, 580, 680, 260, {
      radius: 26,
      fill: COL.amber,
      border: COL.amber,
      alpha: clamp(f2),
    });
    drawTight(ctx, 'THE TOOLS WE USE TO FIX THAT?', 1168, 650, {
      font: '700 24px InterBold',
      align: 'left',
      color: 'rgba(255,255,255,0.85)',
      alpha: clamp(f2),
    });
    drawTight(ctx, 'FORCE #2', 1168, 745, {
      font: '800 88px InterExtraBold',
      align: 'left',
      color: COL.white,
      alpha: clamp(f2),
    });
  }
}

// ============================================================================
// SCENE 06 (166.197 -> 229.417s): THE EFFICIENCY TRAP (Cowan, Burkeman, AI 2025)
// ============================================================================
function drawScene06(ctx, t, paperBg) {
  ctx.drawImage(paperBg, 0, 0);
  const l = t - S[6].start;
  drawChapterHeader(ctx, 'FORCE 02', 'THE EFFICIENCY TRAP', l, S[6].dur, true);

  if (l < 19.2) {
    const outA = l < 18.0 ? 1 : 1 - easeInOutCubic(norm(l, 18.0, 19.0));
    ctx.save();
    ctx.globalAlpha = outA;

    drawBadgePill(ctx, 'HISTORIAN RUTH SCHWARTZ COWAN', 120, 168, {
      bg: COL.amber,
      fg: COL.white,
      align: 'left',
    });
    drawMaskedLine(ctx, 'MACHINES MADE WORK EASIER.', 120, 260, norm(l, 0.4, 1.4), {
      font: '800 58px InterExtraBold',
      align: 'left',
    });
    drawMaskedLine(ctx, 'SO WE DID MORE OF IT.', 120, 336, norm(l, 14.5, 15.8), {
      font: '800 58px InterExtraBold',
      align: 'left',
      color: COL.coral,
    });

    drawCard(ctx, 120, 420, 810, 480, { radius: 26, border: COL.borderLight });
    drawTight(ctx, 'WASHED ONCE PER WEEK', 168, 490, { font: '800 32px InterExtraBold', align: 'left', color: COL.inkSoft });
    ctx.strokeStyle = COL.inkMute;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(168, 550, 160, 190, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(248, 655, 48, 0, Math.PI * 2);
    ctx.stroke();
    drawTight(ctx, 'EXPECTATION: LESS WORK', 368, 650, { font: '700 26px InterBold', align: 'left', color: COL.inkMute });

    const riseP = easeOutQuart(norm(l, 8.8, 12.0));
    drawCard(ctx, 990, 420, 810, 480, { radius: 26, border: COL.coral, borderW: 2.5, alpha: clamp(riseP * 2) });
    drawTight(ctx, 'STANDARDS ROSE INSTEAD', 1038, 490, { font: '800 32px InterExtraBold', align: 'left', color: COL.coral });
    drawTight(ctx, 'WASHED AFTER 1 WEAR', 1038, 560, { font: '700 40px InterBold', align: 'left', color: COL.ink });
    ctx.fillStyle = '#FEE2E2';
    ctx.beginPath();
    ctx.roundRect(1038, 640, 710, 64, 14);
    ctx.fill();
    ctx.fillStyle = COL.coral;
    ctx.beginPath();
    ctx.roundRect(1038, 640, 710 * riseP, 64, 14);
    ctx.fill();
    drawTight(ctx, 'TOTAL WORK INCREASED', 1038, 760, { font: '800 30px InterExtraBold', align: 'left', color: COL.coral });

    ctx.restore();
  }

  if (l >= 18.8 && l < 39.2) {
    const inB = easeOutQuart(norm(l, 18.8, 19.6));
    const outB = l < 37.8 ? 1 : 1 - easeInOutCubic(norm(l, 37.8, 39.0));
    ctx.save();
    ctx.globalAlpha = inB * outB;

    drawBadgePill(ctx, 'OLIVER BURKEMAN', 120, 168, {
      bg: COL.cobalt,
      fg: COL.white,
      align: 'left',
    });
    drawMaskedLine(ctx, 'THE EFFICIENCY TRAP', 120, 265, norm(l, 29.0, 30.2), {
      font: '800 72px InterExtraBold',
      align: 'left',
      color: COL.cobalt,
    });

    drawCard(ctx, 120, 355, 1680, 540, { radius: 28, border: COL.borderLight });
    const fastP = easeOutQuart(norm(l, 21.5, 25.0));
    const inboxCount = l < 25.2 ? Math.round(lerp(18, 0, fastP)) : Math.round(lerp(0, 34, easeOutCubic(norm(l, 25.2, 33.5))));

    drawCard(ctx, 180, 430, 620, 380, { radius: 24, fill: '#EFF6FF', border: COL.cobalt, borderW: 2 });
    drawTight(ctx, 'YOU REPLY FASTER', 224, 500, { font: '800 34px InterExtraBold', align: 'left', color: COL.cobalt });
    drawTight(ctx, 'Clean inbox for 5 minutes...', 224, 570, { font: '500 28px InterRegular', align: 'left', color: COL.inkSoft });
    drawBadgePill(ctx, 'NO FREE TIME BOUGHT', 224, 710, { bg: COL.ink, fg: COL.white, align: 'left' });

    drawCleanArrow(ctx, 830, 580, 1080, 580, COL.cobalt, clamp((l - 21.5) * 1.2), 4);
    drawCleanArrow(ctx, 1080, 660, 830, 660, COL.coral, clamp((l - 24.5) * 1.2), 4);

    drawCard(ctx, 1110, 430, 630, 380, { radius: 24, fill: '#FEF2F2', border: COL.coral, borderW: 2 });
    drawTight(ctx, 'UNREAD INBOX', 1425, 500, { font: '800 24px InterExtraBold', color: COL.inkMute, tracking: 1.5 });
    drawTight(ctx, String(inboxCount), 1425, 630, {
      font: '800 132px InterExtraBold',
      color: inboxCount === 0 ? COL.sage : COL.coral,
    });
    drawTight(ctx, inboxCount === 0 ? 'INBOX ZERO!' : 'IT JUST FILLED UP FASTER', 1425, 750, {
      font: '800 28px InterExtraBold',
      color: inboxCount === 0 ? COL.sage : COL.coral,
    });
    ctx.restore();
  }

  if (l >= 38.8) {
    const cIn = easeOutQuart(norm(l, 38.8, 39.8));
    ctx.save();
    ctx.globalAlpha = cIn;

    drawBadgePill(ctx, '2025 DEVELOPER STUDY  ·  AI TOOLS', 120, 168, {
      bg: COL.ink,
      fg: COL.white,
      align: 'left',
    });
    drawMaskedLine(ctx, 'FEELING PRODUCTIVE ≠ BEING PRODUCTIVE', 120, 260, norm(l, 51.5, 53.0), {
      font: '800 54px InterExtraBold',
      align: 'left',
      color: COL.ink,
    });

    const leftP = easeOutQuart(norm(l, 40.8, 43.2));
    const rightP = easeOutQuart(norm(l, 44.5, 47.0));

    drawCard(ctx, 120, 340, 810, 510, { radius: 28, border: COL.cobalt, borderW: 2.5 });
    drawBadgePill(ctx, 'WHAT DEVELOPERS FELT', 168, 412, { bg: COL.cobalt, fg: COL.white, align: 'left' });
    drawTight(ctx, '+20%', 168, 550, { font: '800 140px InterExtraBold', align: 'left', color: COL.cobalt, alpha: leftP });
    drawTight(ctx, 'FASTER WITH AI', 168, 668, { font: '800 40px InterExtraBold', align: 'left', color: COL.ink, alpha: leftP });
    ctx.fillStyle = '#DBEAFE';
    ctx.beginPath();
    ctx.roundRect(168, 740, 710, 44, 12);
    ctx.fill();
    ctx.fillStyle = COL.cobalt;
    ctx.beginPath();
    ctx.roundRect(168, 740, 710 * 0.72 * leftP, 44, 12);
    ctx.fill();

    drawCard(ctx, 990, 340, 810, 510, { radius: 28, border: COL.coral, borderW: 2.5, alpha: clamp(rightP * 2) });
    drawBadgePill(ctx, 'WHAT THE CLOCK SHOWED', 1038, 412, { bg: COL.coral, fg: COL.white, align: 'left', alpha: clamp(rightP * 2) });
    drawTight(ctx, '19%', 1038, 550, { font: '800 140px InterExtraBold', align: 'left', color: COL.coral, alpha: rightP });
    drawTight(ctx, 'SLOWER IN REALITY', 1038, 668, { font: '800 40px InterExtraBold', align: 'left', color: COL.ink, alpha: rightP });
    ctx.fillStyle = '#FEE2E2';
    ctx.beginPath();
    ctx.roundRect(1038, 740, 710, 44, 12);
    ctx.fill();
    ctx.fillStyle = COL.coral;
    ctx.beginPath();
    ctx.roundRect(1038, 740, 710 * 0.68 * rightP, 44, 12);
    ctx.fill();

    if (l >= 56.5) {
      drawTight(ctx, 'The tools speed up. Then the work speeds up to match.', W * 0.5, 926, {
        font: '400 38px SerifItalic',
        color: COL.slate,
        alpha: easeOutCubic(norm(l, 56.5, 58.2)),
      });
    }
    ctx.restore();
  }
}

// ============================================================================
// SCENE 07 (229.417 -> 278.466s): PARKINSON'S LAW (1955 POSTCARD + 34->55 DAYS)
// ============================================================================
function drawScene07(ctx, t, paperBg) {
  ctx.drawImage(paperBg, 0, 0);
  const l = t - S[7].start;
  drawChapterHeader(ctx, '1955  ·  CYRIL NORTHCOTE PARKINSON', "PARKINSON'S LAW", l, S[7].dur, true);

  if (l < 32.0) {
    const outA = l < 30.8 ? 1 : 1 - easeInOutCubic(norm(l, 30.8, 31.8));
    ctx.save();
    ctx.globalAlpha = outA;

    drawCard(ctx, 120, 150, 1680, 260, {
      radius: 26,
      fill: '#F7F1E5',
      border: COL.amber,
      borderW: 2.2,
      alpha: easeOutQuart(norm(l, 2.5, 3.8)),
    });
    drawTight(ctx, '“Work expands so as to fill the time', W * 0.5, 240, {
      font: '400 48px SerifItalic',
      color: COL.ink,
      alpha: easeOutQuart(norm(l, 10.5, 12.2)),
    });
    drawTight(ctx, 'available for its completion.”', W * 0.5, 315, {
      font: '700 48px SerifBoldItalic',
      color: COL.amber,
      alpha: easeOutQuart(norm(l, 12.5, 14.2)),
    });

    if (l >= 16.0) {
      const pIn = easeOutQuart(norm(l, 16.0, 17.2));
      drawCard(ctx, 120, 460, 1680, 440, { radius: 28, border: COL.borderLight, alpha: pIn });
      drawBadgePill(ctx, '1 POSTCARD  ·  1 ENTIRE DAY', 168, 526, { bg: COL.ink, fg: COL.white, align: 'left', alpha: pIn });

      // Total segments width + gaps: 320+18 + 320+18 + 260+18 + 310 = 1264 -> ends at 1432, then arrow 1452..1532, POSTBOX 1556..1752!
      const segs = [
        { label: '1 HR', desc: 'Find postcard', w: 320, col: COL.cobalt, delay: 20.8 },
        { label: '1 HR', desc: 'Find glasses', w: 320, col: COL.amber, delay: 22.8 },
        { label: '30 MIN', desc: 'Write address', w: 260, col: COL.sage, delay: 24.8 },
        { label: '20 MIN', desc: 'Umbrella or not?', w: 310, col: COL.coral, delay: 26.8 },
      ];
      let sx = 168;
      for (let i = 0; i < segs.length; i++) {
        const sg = segs[i];
        const sP = easeOutQuart(norm(l, sg.delay, sg.delay + 1.2));
        ctx.save();
        ctx.globalAlpha = clamp(sP * 1.4);
        ctx.fillStyle = sg.col;
        ctx.beginPath();
        ctx.roundRect(sx, 620, sg.w * sP, 74, 16);
        ctx.fill();
        if (sP > 0.45) {
          drawTight(ctx, sg.label, sx + sg.w * 0.5, 657, {
            font: '800 24px InterExtraBold',
            color: COL.white,
          });
          drawTight(ctx, sg.desc, sx + sg.w * 0.5, 742, {
            font: '700 23px InterBold',
            color: COL.ink,
          });
        }
        ctx.restore();
        sx += sg.w + 18;
      }

      const pbP = easeOutQuart(norm(l, 28.5, 29.8));
      drawCleanArrow(ctx, 1452, 657, 1532, 657, COL.inkMute, pbP, 3.5);
      drawCard(ctx, 1556, 608, 196, 98, {
        radius: 18,
        fill: '#F1F5F9',
        border: COL.inkMute,
        alpha: pbP,
      });
      drawTight(ctx, 'POSTBOX', 1654, 657, {
        font: '800 22px InterExtraBold',
        color: COL.ink,
        alpha: pbP,
      });
    }
    ctx.restore();
  }

  if (l >= 31.5) {
    const bIn = easeOutQuart(norm(l, 31.5, 32.5));
    ctx.save();
    ctx.globalAlpha = bIn;

    drawMaskedLine(ctx, 'WE ARE ALSO BAD AT GUESSING.', 120, 175, norm(l, 31.5, 32.8), {
      font: '800 62px InterExtraBold',
      align: 'left',
    });

    drawCard(ctx, 120, 260, 1680, 500, { radius: 28, border: COL.borderLight });
    drawTight(ctx, 'CLASSIC THESIS COMPLETION STUDY', 168, 324, {
      font: '800 24px InterExtraBold',
      align: 'left',
      color: COL.inkMute,
      tracking: 1.5,
    });

    const expP = easeOutQuart(norm(l, 33.8, 36.2));
    const actP = easeOutQuart(norm(l, 38.0, 41.0));

    drawTight(ctx, 'STUDENTS EXPECTED', 168, 430, { font: '700 28px InterBold', align: 'left', color: COL.cobalt });
    ctx.fillStyle = '#E6DFD3';
    ctx.beginPath();
    ctx.roundRect(168, 466, 1220, 68, 16);
    ctx.fill();
    ctx.fillStyle = COL.cobalt;
    ctx.beginPath();
    ctx.roundRect(168, 466, (34 / 60) * 1220 * expP, 68, 16);
    ctx.fill();
    drawTight(ctx, '34 DAYS', 1425, 500, {
      font: '800 54px InterExtraBold',
      align: 'left',
      color: COL.cobalt,
      alpha: expP,
    });

    drawTight(ctx, 'ACTUALLY TOOK', 168, 595, { font: '700 28px InterBold', align: 'left', color: COL.coral });
    ctx.fillStyle = '#E6DFD3';
    ctx.beginPath();
    ctx.roundRect(168, 632, 1220, 68, 16);
    ctx.fill();
    ctx.fillStyle = COL.coral;
    ctx.beginPath();
    ctx.roundRect(168, 632, (55 / 60) * 1220 * actP, 68, 16);
    ctx.fill();
    drawTight(ctx, '55 DAYS', 1425, 666, {
      font: '800 54px InterExtraBold',
      align: 'left',
      color: COL.coral,
      alpha: actP,
    });

    if (l >= 44.0) {
      drawTight(ctx, 'Time was never the real problem.', W * 0.5, 865, {
        font: '800 52px InterExtraBold',
        color: COL.ink,
        alpha: easeOutQuart(norm(l, 45.8, 47.4)),
      });
    }
    ctx.restore();
  }
}

// ============================================================================
// SCENE 08 (278.466 -> 330.216s): YOUR DAY IN SLIVERS (DARK STUDIO CONTRAST)
// ============================================================================
function drawScene08(ctx, t, _paperBg, nightBg) {
  ctx.drawImage(nightBg, 0, 0);
  ctx.drawImage(microGridHaloNight, W * 0.5 - 410, H * 0.5 - 410);
  const l = t - S[8].start;
  drawChapterHeader(ctx, 'ATTENTION FRAGMENTATION', 'YOUR DAY IN SLIVERS', l, S[8].dur, false);

  if (l < 23.0) {
    const outA = l < 21.8 ? 1 : 1 - easeInOutCubic(norm(l, 21.8, 22.8));
    ctx.save();
    ctx.globalAlpha = outA;

    drawCard(ctx, 120, 140, 810, 210, { radius: 24, fill: COL.cardNight, border: COL.borderNight, onLight: false });
    drawTight(ctx, '24 HOURS ON PAPER', 164, 195, { font: '700 22px InterBold', align: 'left', color: COL.nightSoft });
    ctx.fillStyle = COL.cobaltLight;
    ctx.beginPath();
    ctx.roundRect(164, 232, 720, 68, 14);
    ctx.fill();
    drawTight(ctx, 'LOOKS LIKE PLENTY', 524, 266, { font: '800 26px InterExtraBold', color: COL.white });

    drawCard(ctx, 990, 140, 810, 210, { radius: 24, fill: COL.cardNight, border: COL.coralLight, borderW: 2, onLight: false });
    drawTight(ctx, 'AS ATTENTION', 1034, 195, { font: '700 22px InterBold', align: 'left', color: COL.coralLight });
    for (let s = 0; s < 16; s++) {
      const sx = 1034 + s * 45;
      ctx.fillStyle = s % 2 === 0 ? COL.coralLight : '#334155';
      ctx.beginPath();
      ctx.roundRect(sx, 232, 24, 68, 6);
      ctx.fill();
    }

    if (l >= 7.8) {
      const gmIn = easeOutQuart(norm(l, 7.8, 9.2));
      drawCard(ctx, 120, 400, 1680, 520, { radius: 28, fill: COL.cardNight, border: COL.borderNight, alpha: gmIn, onLight: false });
      drawBadgePill(ctx, 'GLORIA MARK  ·  AVERAGE SCREEN FOCUS BEFORE SWITCHING', 168, 466, {
        bg: 'rgba(79, 125, 243, 0.22)',
        fg: '#93C5FD',
        align: 'left',
        alpha: gmIn,
      });

      const dropP = easeOutQuart(norm(l, 15.0, 18.8));
      drawCard(ctx, 168, 540, 740, 320, { radius: 22, fill: '#152033', border: COL.cobaltLight, alpha: gmIn, onLight: false });
      drawTight(ctx, 'EARLY 2000s', 216, 606, { font: '800 24px InterExtraBold', align: 'left', color: COL.nightSoft });
      drawTight(ctx, '2m 30s', 216, 708, { font: '800 108px InterExtraBold', align: 'left', color: COL.cobaltLight });
      drawTight(ctx, '150 SECONDS PER SCREEN', 216, 804, { font: '700 22px InterBold', align: 'left', color: COL.nightSoft });

      drawCleanArrow(ctx, 926, 700, 996, 700, COL.coralLight, dropP, 4.5);

      drawCard(ctx, 1020, 540, 732, 320, { radius: 22, fill: '#2B1925', border: COL.coralLight, borderW: 2.5, alpha: gmIn * clamp(dropP * 1.4), onLight: false });
      drawTight(ctx, 'RECENT STUDIES', 1068, 606, { font: '800 24px InterExtraBold', align: 'left', color: '#FDA4AF' });
      drawTight(ctx, '47 sec', 1068, 708, { font: '800 116px InterExtraBold', align: 'left', color: COL.coralLight });
      drawTight(ctx, '68% SHORTER FOCUS SPAN', 1068, 804, { font: '700 22px InterBold', align: 'left', color: '#FECDD3' });
    }
    ctx.restore();
  }

  if (l >= 22.5) {
    const inB = easeOutQuart(norm(l, 22.5, 23.5));
    ctx.save();
    ctx.globalAlpha = inB;

    drawCard(ctx, 120, 140, 1680, 270, { radius: 26, fill: COL.cardNight, border: COL.borderNight, onLight: false });
    drawBadgePill(ctx, 'MICROSOFT WORK DATA  ·  EVERY ~2 MINUTES', 168, 200, {
      bg: COL.amber,
      fg: COL.white,
      align: 'left',
    });

    const pings = ['MEETING', 'EMAIL', 'CHAT', 'EMAIL', 'CHAT', 'MEETING'];
    for (let i = 0; i < pings.length; i++) {
      const px = 168 + i * 268;
      const pPop = springSettle(norm(l, 23.5 + i * 0.45, 24.3 + i * 0.45));
      drawCard(ctx, px, 265, 238, 92, {
        radius: 16,
        fill: '#1E293B',
        border: i % 2 === 0 ? COL.coralLight : COL.cobaltLight,
        alpha: clamp(pPop),
        onLight: false,
      });
      drawTight(ctx, pings[i], px + 119, 312, { font: '800 24px InterExtraBold', color: COL.white, alpha: clamp(pPop) });
    }

    if (l >= 31.2) {
      const slIn = easeOutQuart(norm(l, 31.2, 32.8));
      drawCard(ctx, 120, 450, 1680, 470, { radius: 28, fill: COL.cardNight, border: COL.coralLight, borderW: 2, alpha: slIn, onLight: false });
      drawBadgePill(ctx, 'SOPHIE LEROY  ·  ATTENTION RESIDUE', 168, 514, { bg: COL.coral, fg: COL.white, align: 'left', alpha: slIn });

      const tasks = ['TASK A (UNFINISHED)', 'TASK B', 'TASK C'];
      for (let i = 0; i < 3; i++) {
        const tx = 168 + i * 540;
        drawCard(ctx, tx, 575, 440, 165, { radius: 20, fill: '#172236', border: COL.borderNight, alpha: slIn, onLight: false });
        drawTight(ctx, tasks[i], tx + 36, 622, { font: '800 24px InterExtraBold', align: 'left', color: COL.white });

        const resFrac = i === 0 ? 1.0 : i === 1 ? 0.45 : 0.35;
        ctx.fillStyle = i === 0 ? COL.coralLight : 'rgba(240, 99, 86, 0.55)';
        ctx.beginPath();
        ctx.roundRect(tx + 36, 668, 368 * resFrac, 34, 8);
        ctx.fill();
        if (i > 0) {
          drawTight(ctx, 'RESIDUE', tx + 36 + 368 * resFrac + 18, 685, {
            font: '700 16px InterBold',
            align: 'left',
            color: '#FDA4AF',
          });
        }
        if (i < 2) {
          drawCleanArrow(ctx, tx + 458, 658, tx + 522, 658, COL.coralLight, slIn, 3.5);
        }
      }

      drawTight(ctx, "Your day doesn't run out of hours — it runs out of whole pieces of attention.", W * 0.5, 838, {
        font: '400 36px SerifItalic',
        color: COL.nightText,
        alpha: easeOutCubic(norm(l, 44.0, 46.5)),
      });
    }
    ctx.restore();
  }
}

// ============================================================================
// SCENE 09 (330.216 -> 376.950s): CLIMAX FORCE #3 — THE LIST & 4,000 WEEKS
// ============================================================================
function drawScene09(ctx, t, paperBg) {
  ctx.drawImage(paperBg, 0, 0);
  const l = t - S[9].start;
  drawChapterHeader(ctx, 'FORCE 03  ·  THE CLIMAX', 'THE LIST ITSELF', l, S[9].dur, true);

  if (l < 22.0) {
    const outA = l < 20.8 ? 1 : 1 - easeInOutCubic(norm(l, 20.8, 21.8));
    ctx.save();
    ctx.globalAlpha = outA;

    drawCard(ctx, 120, 175, 760, 680, { radius: 28, border: COL.borderLight });
    drawBadgePill(ctx, 'WHAT WE ASSUME', 168, 240, { bg: COL.inkMute, fg: COL.white, align: 'left' });
    drawTight(ctx, 'A CONTAINER', 168, 330, { font: '800 58px InterExtraBold', align: 'left', color: COL.inkMute });
    drawTight(ctx, 'Tasks in → Tasks out → 0', 168, 405, { font: '600 30px InterSemiBold', align: 'left', color: COL.inkSoft });

    const crossP = easeOutQuart(norm(l, 9.2, 10.6));
    if (crossP > 0.05) {
      ctx.strokeStyle = COL.coral;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(168, 330);
      ctx.lineTo(168 + 420 * crossP, 330);
      ctx.stroke();
    }

    const rIn = easeOutQuart(norm(l, 9.5, 11.2));
    drawCard(ctx, 960, 175, 840, 680, { radius: 28, border: COL.cobalt, borderW: 2.5, alpha: rIn });
    drawBadgePill(ctx, 'WHAT IT REALLY IS', 1008, 240, { bg: COL.cobalt, fg: COL.white, align: 'left', alpha: rIn });
    drawTight(ctx, 'A RECORD OF WHAT', 1008, 330, { font: '800 52px InterExtraBold', align: 'left', color: COL.ink, alpha: rIn });
    drawTight(ctx, "YOU'VE NOTICED.", 1008, 396, { font: '800 52px InterExtraBold', align: 'left', color: COL.cobalt, alpha: rIn });

    const noticed = ['A shelf to fix', 'A course to take', 'A friend you meant to call back'];
    for (let i = 0; i < 3; i++) {
      const nIn = springSettle(norm(l, 14.0 + i * 1.4, 15.2 + i * 1.4));
      const ny = 485 + i * 108;
      drawCard(ctx, 1008, ny, 744, 82, { radius: 16, fill: '#F8FAFC', border: '#CBD5E1', alpha: clamp(nIn) });
      drawTight(ctx, `•  ${noticed[i]}`, 1044, ny + 41, { font: '600 28px InterSemiBold', align: 'left', color: COL.ink, alpha: clamp(nIn) });
    }
    ctx.restore();
  }

  if (l >= 21.5) {
    const bIn = easeOutQuart(norm(l, 21.5, 22.8));
    const finalFocus = easeInOutCubic(norm(l, 38.5, 41.2));
    ctx.save();
    ctx.globalAlpha = bIn * (1 - finalFocus);

    drawTight(ctx, 'Noticing never ends. Your time does.', W * 0.5, 152, {
      font: '800 56px InterExtraBold',
      color: COL.ink,
    });
    drawTight(ctx, '80 YEARS  ≈  4,000 WEEKS', W * 0.5, 220, {
      font: '800 32px InterExtraBold',
      color: COL.cobalt,
      tracking: 1.5,
    });

    // weeksGridSprite is 1397×557 — fits with generous 81px side margins inside 1560×690 card!
    drawCard(ctx, 180, 280, 1560, 690, { radius: 28, border: COL.borderLight });
    ctx.drawImage(weeksGridSprite, 261, 326);
    drawTight(ctx, '1 SQUARE = 1 WEEK OF AN 80-YEAR LIFE', W * 0.5, 926, {
      font: '700 20px InterBold',
      color: COL.inkMute,
      tracking: 1.5,
    });
    ctx.restore();

    if (l >= 38.5) {
      const chIn = easeOutQuart(norm(l, 40.5, 42.5));
      const heroPop = springSettle(norm(l, 44.2, 45.6));
      ctx.save();
      ctx.globalAlpha = chIn;
      drawTight(ctx, "The real skill isn't finishing.", W * 0.5, 440, {
        font: '400 54px SerifItalic',
        color: COL.inkSoft,
      });
      drawTight(ctx, "IT'S CHOOSING.", W * 0.5, 570, {
        font: '800 124px InterExtraBold',
        color: COL.cobalt,
        scale: lerp(0.88, 1.0, clamp(heroPop)),
        alpha: clamp(heroPop * 1.5),
      });
      ctx.restore();
    }
  }
}

// ============================================================================
// SCENE 10 (376.950 -> 442.555s): A DIFFERENT WAY — 4 HABITS + SLEEP LAB
// ============================================================================
function drawScene10(ctx, t, paperBg, nightBg) {
  const l = t - S[10].start;
  const nightMix = easeInOutCubic(norm(l, 44.2, 46.2));
  ctx.drawImage(paperBg, 0, 0);
  if (nightMix > 0.01) {
    ctx.save();
    ctx.globalAlpha = nightMix;
    ctx.drawImage(nightBg, 0, 0);
    ctx.restore();
  }

  drawChapterHeader(ctx, 'A DIFFERENT WAY', 'AN ORDINARY TUESDAY', l, S[10].dur, nightMix < 0.5);

  const stepTimes = [3.5, 22.4, 33.8, 43.8];
  let activeStep = 0;
  for (let i = 0; i < 4; i++) if (l >= stepTimes[i]) activeStep = i + 1;

  for (let i = 0; i < 4; i++) {
    const sx = 120 + i * 432;
    const isCur = activeStep === i + 1;
    const isPast = activeStep > i + 1;
    drawCard(ctx, sx, 118, 396, 68, {
      radius: 16,
      fill: isCur ? COL.sage : nightMix > 0.5 ? COL.cardNight : COL.cardLight,
      border: isCur ? COL.sage : isPast ? COL.sageLight : nightMix > 0.5 ? COL.borderNight : COL.borderLight,
      onLight: nightMix < 0.5,
    });
    drawTight(ctx, `0${i + 1}  ·  ${['ONE THING', 'URGENCY', 'ATTENTION', 'PRE-BED'][i]}`, sx + 198, 152, {
      font: '800 20px InterExtraBold',
      color: isCur ? COL.white : isPast ? COL.sageLight : nightMix > 0.5 ? COL.nightSoft : COL.inkSoft,
    });
  }

  if (l < 22.8) {
    const out1 = l < 21.8 ? 1 : 1 - easeInOutCubic(norm(l, 21.8, 22.6));
    ctx.save();
    ctx.globalAlpha = out1;
    drawMaskedLine(ctx, '1. PICK A SINGLE THING THAT MATTERS TODAY.', 120, 290, norm(l, 3.6, 5.0), {
      font: '800 54px InterExtraBold',
      align: 'left',
      color: COL.ink,
    });
    drawCard(ctx, 120, 385, 800, 510, { radius: 28, border: COL.borderLight });
    drawBadgePill(ctx, 'TERESA AMABILE', 168, 452, { bg: COL.cobalt, fg: COL.white, align: 'left' });
    drawTight(ctx, '12,000', 168, 575, { font: '800 120px InterExtraBold', align: 'left', color: COL.cobalt });
    drawTight(ctx, 'DAILY WORK DIARIES STUDIED', 168, 675, { font: '700 26px InterBold', align: 'left', color: COL.inkSoft });

    drawCard(ctx, 980, 385, 820, 510, { radius: 28, fill: '#ECFDF5', border: COL.sage, borderW: 2.5 });
    drawTight(ctx, 'THE BIGGEST MOOD LIFT', 1028, 460, { font: '800 24px InterExtraBold', align: 'left', color: COL.sage });
    drawTight(ctx, 'Progress on meaningful work', 1028, 560, { font: '800 44px InterExtraBold', align: 'left', color: COL.ink });
    drawTight(ctx, '— not finishing everything.', 1028, 632, { font: '400 38px SerifItalic', align: 'left', color: COL.sage });
    const prog = easeOutQuart(norm(l, 13.0, 17.5));
    ctx.fillStyle = '#D1FAE5';
    ctx.beginPath();
    ctx.roundRect(1028, 720, 720, 48, 12);
    ctx.fill();
    ctx.fillStyle = COL.sage;
    ctx.beginPath();
    ctx.roundRect(1028, 720, 720 * 0.78 * prog, 48, 12);
    ctx.fill();
    ctx.restore();
  }

  if (l >= 22.6 && l < 34.4) {
    const in2 = easeOutQuart(norm(l, 22.6, 23.4));
    const out2 = l < 33.4 ? 1 : 1 - easeInOutCubic(norm(l, 33.4, 34.2));
    ctx.save();
    ctx.globalAlpha = in2 * out2;
    drawMaskedLine(ctx, '2. BE SUSPICIOUS OF URGENCY.', 120, 290, norm(l, 22.8, 24.0), {
      font: '800 62px InterExtraBold',
      align: 'left',
    });

    drawCard(ctx, 120, 390, 790, 480, { radius: 28, fill: '#FEF2F2', border: COL.coral, borderW: 2 });
    drawBadgePill(ctx, 'LOUDEST', 168, 460, { bg: COL.coral, fg: COL.white, align: 'left' });
    drawTight(ctx, 'TICKING CLOCK TASK', 168, 560, { font: '800 44px InterExtraBold', align: 'left', color: COL.coral });
    drawTight(ctx, 'Pulls your attention first — pays off less.', 168, 640, { font: '500 28px InterRegular', align: 'left', color: COL.inkSoft });

    drawCard(ctx, 1010, 390, 790, 480, { radius: 28, fill: '#ECFDF5', border: COL.sage, borderW: 2.5 });
    drawBadgePill(ctx, 'HIGHEST VALUE', 1058, 460, { bg: COL.sage, fg: COL.white, align: 'left' });
    drawTight(ctx, 'IMPORTANT WORK', 1058, 560, { font: '800 44px InterExtraBold', align: 'left', color: COL.sage });
    drawTight(ctx, 'Quietly pays off much more over time.', 1058, 640, { font: '500 28px InterRegular', align: 'left', color: COL.ink });
    ctx.restore();
  }

  if (l >= 34.2 && l < 45.0) {
    const in3 = easeOutQuart(norm(l, 34.2, 35.0));
    const out3 = l < 44.0 ? 1 : 1 - easeInOutCubic(norm(l, 44.0, 44.8));
    ctx.save();
    ctx.globalAlpha = in3 * out3;
    drawMaskedLine(ctx, '3. GUARD YOUR ATTENTION.', 120, 290, norm(l, 34.4, 35.6), {
      font: '800 64px InterExtraBold',
      align: 'left',
    });
    drawCard(ctx, 120, 390, 1680, 480, { radius: 28, border: COL.cobalt, borderW: 2 });
    drawTight(ctx, '3× PER DAY', 220, 560, { font: '800 130px InterExtraBold', align: 'left', color: COL.cobalt });
    drawTight(ctx, 'EMAIL CHECK LIMIT', 220, 680, { font: '800 34px InterExtraBold', align: 'left', color: COL.ink });
    drawBadgePill(ctx, 'MEASURABLY LESS STRESSED', 220, 775, { bg: COL.sage, fg: COL.white, align: 'left', h: 52 });
    ctx.restore();
  }

  if (l >= 44.5) {
    const in4 = easeOutQuart(norm(l, 44.5, 45.8));
    ctx.save();
    ctx.globalAlpha = in4;

    drawMaskedLine(ctx, "4. WRITE TOMORROW'S SPECIFIC LIST BEFORE BED.", 120, 285, norm(l, 46.8, 48.2), {
      font: '800 52px InterExtraBold',
      align: 'left',
      color: COL.white,
    });

    drawCard(ctx, 120, 380, 780, 520, { radius: 28, fill: COL.cardNight, border: COL.sageLight, borderW: 2.2, onLight: false });
    drawBadgePill(ctx, '5 MINUTES BEFORE SLEEP', 168, 445, { bg: COL.sageLight, fg: COL.nightTop, align: 'left' });
    const rows = ['09:00 AM — Draft Q2 intro section', '10:30 AM — Call dental clinic', '02:00 PM — Review team slides'];
    for (let i = 0; i < 3; i++) {
      const rIn = easeOutQuart(norm(l, 48.5 + i * 0.8, 49.6 + i * 0.8));
      drawCard(ctx, 168, 515 + i * 98, 684, 76, {
        radius: 14,
        fill: '#132436',
        border: '#2D4A63',
        alpha: rIn,
        onLight: false,
      });
      drawTight(ctx, rows[i], 200, 553 + i * 98, { font: '600 24px InterSemiBold', align: 'left', color: COL.white, alpha: rIn });
    }
    drawTight(ctx, 'Parked cleanly. Brain lets go.', 168, 845, {
      font: '400 30px SerifItalic',
      align: 'left',
      color: '#99F6E4',
      alpha: easeOutCubic(norm(l, 59.5, 62.0)),
    });

    const slIn = easeOutQuart(norm(l, 51.0, 53.0));
    drawCard(ctx, 960, 380, 840, 520, { radius: 28, fill: COL.cardNight, border: COL.cobaltLight, borderW: 2, alpha: slIn, onLight: false });
    drawBadgePill(ctx, 'SLEEP LAB STUDY', 1008, 445, { bg: COL.cobaltLight, fg: COL.white, align: 'left', alpha: slIn });
    drawTight(ctx, '9 MIN', 1008, 590, { font: '800 138px InterExtraBold', align: 'left', color: COL.sageLight, alpha: slIn });
    drawTight(ctx, 'FASTER TO FALL ASLEEP', 1008, 700, { font: '800 38px InterExtraBold', align: 'left', color: COL.white, alpha: slIn });
    drawTight(ctx, 'vs writing about tasks already completed.', 1008, 768, { font: '500 26px InterRegular', align: 'left', color: COL.nightSoft, alpha: slIn });

    ctx.restore();
  }
}

// ============================================================================
// SCENE 11 (442.555 -> 465.000s): THE SERENE FINALE
// ============================================================================
function drawScene11(ctx, t, paperBg) {
  ctx.drawImage(paperBg, 0, 0);
  ctx.drawImage(microGridHalo, W * 0.5 - 410, H * 0.5 - 410);
  const l = t - S[11].start;
  drawChapterHeader(ctx, 'THE REFRAME', 'A GOOD DAY', l, S[11].dur, true);

  if (l < 9.4) {
    const outA = l < 8.4 ? 1 : 1 - easeInOutCubic(norm(l, 8.4, 9.2));
    ctx.save();
    ctx.globalAlpha = outA;

    drawMaskedLine(ctx, 'YOUR LIST WILL PROBABLY', 120, 290, norm(l, 0.2, 1.2), {
      font: '800 62px InterExtraBold',
      align: 'left',
    });
    drawMaskedLine(ctx, 'NEVER BE EMPTY.', 120, 370, norm(l, 0.8, 1.8), {
      font: '800 62px InterExtraBold',
      align: 'left',
      color: COL.sage,
    });
    drawTight(ctx, "That's a good sign.", 120, 470, {
      font: '400 42px SerifItalic',
      align: 'left',
      color: COL.inkSoft,
      alpha: easeOutCubic(norm(l, 2.5, 4.0)),
    });
    drawTight(ctx, 'Your life holds more possibilities than time.', 120, 560, {
      font: '700 34px InterBold',
      align: 'left',
      color: COL.cobalt,
      alpha: easeOutCubic(norm(l, 5.2, 7.0)),
    });

    drawCard(ctx, 1140, 190, 660, 680, { radius: 28, border: COL.sage, borderW: 2 });
    drawBadgePill(ctx, 'POSSIBILITIES', 1188, 256, { bg: '#ECFDF5', fg: COL.sage, align: 'left' });
    for (let i = 0; i < 8; i++) {
      const ry = 335 + i * 62;
      drawCheckIcon(ctx, 1212, ry, 12, i < 3 ? 1 : 0, COL.sage);
      ctx.fillStyle = i < 3 ? '#CBD5E1' : '#E2DCD0';
      ctx.beginPath();
      ctx.roundRect(1248, ry - 8, 480 - (i % 3) * 60, 16, 8);
      ctx.fill();
    }
    ctx.restore();
  }

  if (l >= 8.8) {
    const bIn = easeOutQuart(norm(l, 8.8, 10.0));
    ctx.save();
    ctx.globalAlpha = bIn;

    const qW = drawTight(ctx, '“Did I finish everything?”', W * 0.5, 290, {
      font: '500 38px InterRegular',
      color: COL.inkMute,
      alpha: easeOutCubic(norm(l, 9.5, 11.0)),
    });
    const stP = easeOutQuart(norm(l, 10.8, 12.0));
    if (stP > 0.05) {
      const half = qW * 0.5 + 8;
      ctx.strokeStyle = COL.coral;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - half, 290);
      ctx.lineTo(W * 0.5 - half + half * 2 * stP, 290);
      ctx.stroke();
    }

    drawCard(ctx, 220, 370, 1480, 280, {
      radius: 32,
      border: COL.sage,
      borderW: 2.5,
      alpha: easeOutQuart(norm(l, 12.2, 13.8)),
    });
    drawTight(ctx, '“Did I spend today on something', W * 0.5, 470, {
      font: '700 54px SerifBoldItalic',
      color: COL.ink,
      alpha: easeOutQuart(norm(l, 12.8, 14.5)),
    });
    drawTight(ctx, "I'd choose again?”", W * 0.5, 552, {
      font: '700 56px SerifBoldItalic',
      color: COL.sage,
      alpha: easeOutQuart(norm(l, 13.5, 15.2)),
    });

    if (l >= 16.5) {
      const fIn = springSettle(norm(l, 16.6, 18.2));
      drawBadgePill(ctx, 'THAT WAS A GOOD DAY — EVEN WITH 11 THINGS LEFT.', W * 0.5, 770, {
        bg: COL.sage,
        fg: COL.white,
        font: '800 30px InterExtraBold',
        padX: 40,
        h: 70,
        alpha: clamp(fIn),
      });
    }
    ctx.restore();
  }
}

// ============================================================================
// SCENE ROUTER + TRANSITIONS
// ============================================================================
function renderSceneAt(ctx, paperBg, nightBg, t) {
  if (t < S[2].start) drawScene01(ctx, t, paperBg);
  else if (t < S[3].start) drawScene02(ctx, t, paperBg);
  else if (t < S[4].start) drawScene03(ctx, t, paperBg);
  else if (t < S[5].start) drawScene04(ctx, t, paperBg, nightBg);
  else if (t < S[6].start) drawScene05(ctx, t, paperBg);
  else if (t < S[7].start) drawScene06(ctx, t, paperBg);
  else if (t < S[8].start) drawScene07(ctx, t, paperBg);
  else if (t < S[9].start) drawScene08(ctx, t, paperBg, nightBg);
  else if (t < S[10].start) drawScene09(ctx, t, paperBg);
  else if (t < S[11].start) drawScene10(ctx, t, paperBg, nightBg);
  else drawScene11(ctx, t, paperBg);
}

function txCleanSlide(ctx, bufA, bufB, p, axis = 'x') {
  const ease = easeInOutCubic(p);
  ctx.clearRect(0, 0, W, H);
  if (axis === 'x') {
    const off = Math.round(W * ease);
    ctx.drawImage(bufA, -off, 0);
    ctx.drawImage(bufB, W - off, 0);
  } else {
    const off = Math.round(H * ease);
    ctx.drawImage(bufA, 0, -off);
    ctx.drawImage(bufB, 0, H - off);
  }
}

function txCrossDissolve(ctx, bufA, bufB, p) {
  const ease = easeInOutCubic(p);
  ctx.drawImage(bufA, 0, 0);
  ctx.save();
  ctx.globalAlpha = ease;
  ctx.drawImage(bufB, 0, 0);
  ctx.restore();
}

// ============================================================================
// MAIN SINGLE-STREAM LOW-MEMORY RENDERER (ZERO OOM RISK)
// ============================================================================
async function main() {
  const tStart = Date.now();
  const paperBg = buildPaperBackdrop();
  const nightBg = buildNightBackdrop();

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');

  if (BENCH_ONLY) {
    const sampleTimes = [2, 10, 22, 42, 72, 115, 160, 212, 265, 295, 355, 415, 456];
    const b0 = Date.now();
    for (let r = 0; r < 3; r++) {
      for (const st of sampleTimes) {
        renderSceneAt(ctx, paperBg, nightBg, st);
        ctx.getImageData(0, 0, W, H);
      }
    }
    const el = (Date.now() - b0) / 1000;
    const nf = sampleTimes.length * 3;
    const fps = nf / el;
    console.log(`BENCH 1920x1080: ${nf} frames in ${el.toFixed(2)}s -> ${fps.toFixed(2)} fps (1-worker est ~${(TOTAL_FRAMES / fps / 60).toFixed(1)} min)`);
    return;
  }

  const encoder = spawn(
    'ffmpeg',
    [
      '-y', '-v', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
      '-i', AUDIO_WAV,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'libx264', '-preset', 'fast', '-threads', '3', '-profile:v', 'high', '-level:v', '4.2',
      '-pix_fmt', 'yuv420p', '-crf', '19', '-maxrate', '6000k', '-bufsize', '10000k',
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
    { at: S[2].start, style: 'slideX' },
    { at: S[3].start, style: 'dissolve' },
    { at: S[4].start, style: 'dissolve' },
    { at: S[5].start, style: 'slideY' },
    { at: S[6].start, style: 'slideX' },
    { at: S[7].start, style: 'dissolve' },
    { at: S[8].start, style: 'dissolve' },
    { at: S[9].start, style: 'dissolve' },
    { at: S[10].start, style: 'slideX' },
    { at: S[11].start, style: 'dissolve' },
  ];
  const TR = 0.32;

  for (let frameIdx = 0; frameIdx < TOTAL_FRAMES; frameIdx++) {
    const t = frameIdx / FPS;
    const bnd = boundaries.find((b) => Math.abs(t - b.at) < TR * 0.5);

    if (bnd) {
      const p = norm(t, bnd.at - TR * 0.5, bnd.at + TR * 0.5);
      renderSceneAt(ctxA, paperBg, nightBg, Math.min(bnd.at - 0.01, t));
      renderSceneAt(ctxB, paperBg, nightBg, Math.max(bnd.at + 0.01, t));
      if (bnd.style === 'slideX') txCleanSlide(ctx, bufA, bufB, p, 'x');
      else if (bnd.style === 'slideY') txCleanSlide(ctx, bufA, bufB, p, 'y');
      else txCrossDissolve(ctx, bufA, bufB, p);
    } else {
      renderSceneAt(ctx, paperBg, nightBg, t);
    }

    if (t > 464.5) {
      ctx.fillStyle = `rgba(250, 248, 244, ${norm(t, 464.5, 465.0) * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }

    const outRaw = ctx.getImageData(0, 0, W, H).data;
    if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
      await waitDrain();
    }

    if ((frameIdx + 1) % 360 === 0 || frameIdx + 1 === TOTAL_FRAMES) {
      const el = ((Date.now() - tStart) / 1000).toFixed(1);
      const fps = ((frameIdx + 1) / Math.max(0.1, Number(el))).toFixed(2);
      console.log(`Rendered ${frameIdx + 1}/${TOTAL_FRAMES} (${(((frameIdx + 1) / TOTAL_FRAMES) * 100).toFixed(0)}%) in ${el}s [${fps} fps]`);
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
    encoder.on('error', reject);
  });

  const stat = fs.statSync(OUT_MP4);
  console.log(`ALL_RENDER_COMPLETE: ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${TOTAL_FRAMES} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
