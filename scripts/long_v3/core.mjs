/**
 * Editorial Motion Core — 1920×1080 @ 30 FPS (13,950 frames · 465.000s)
 * Pure matte editorial art direction (zero heavy borders, zero drop shadows, zero neon/AI glow).
 * Exact After Effects cubic-bezier speed-graph solver, 2.5D layered camera parallax,
 * shape-morph primitives, and audio-envelope pacing from voice_clean.wav.
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const TOTAL_FRAMES = 13950; // 465.000s @ 30fps

export const TIMINGS = JSON.parse(fs.readFileSync('tmp_long/scene_timings.json', 'utf8'));
export const S = Object.fromEntries(TIMINGS.scenes.map((s) => [s.scene, s]));
export const ENVELOPE = JSON.parse(fs.readFileSync('tmp_long/audio_envelope_30fps.json', 'utf8'));

// ============================================================================
// EDITORIAL COLOR SYSTEM (Warm Stone Paper + Matte Espresso + Restrained Accents)
// ============================================================================
export const PAL = {
  // Light matte editorial surfaces
  paper: '#F5F4F0',
  paperWarm: '#ECEAE4',
  paperWhite: '#FFFFFF',
  hairline: '#DCD9D2',

  // Dark matte cinema studio
  studio: '#161514',
  studioSurface: '#211F1D',
  studioHairline: '#33302D',
  ink: '#171615',
  inkMid: '#4A4744',
  inkMute: '#7A7671',
  light: '#F5F4F0',
  lightMid: '#C7C3BC',
  lightMute: '#8A857E',

  // Editorial accents (muted & psychologically intentional — zero neon)
  lilac: '#9F8DF7',
  lilacTint: '#ECE8FC',
  lilacDeep: '#4F3CB8',

  sage: '#6EE089',
  sageTint: '#E5F7E8',
  sageDeep: '#1B6E3A',

  amber: '#F0A44E',
  amberTint: '#FBF0E2',
  amberDeep: '#9E540B',

  rose: '#EB7FB8',
  roseTint: '#FAE8F1',
  roseDeep: '#A32D6E',
};

// ============================================================================
// TYPOGRAPHY (Geist + Instrument Serif + JetBrains Mono)
// ============================================================================
const FONT_MAP = [
  ['tmp_long/fonts/Geist-400-normal.woff2', 'Geist400'],
  ['tmp_long/fonts/Geist-500-normal.woff2', 'Geist500'],
  ['tmp_long/fonts/Geist-600-normal.woff2', 'Geist600'],
  ['tmp_long/fonts/Geist-700-normal.woff2', 'Geist700'],
  ['tmp_long/fonts/Geist-800-normal.woff2', 'Geist800'],
  ['tmp_long/fonts/Geist-900-normal.woff2', 'Geist900'],
  ['tmp_long/fonts/InstrumentSerif-400-normal.woff2', 'SerifRegular'],
  ['tmp_long/fonts/InstrumentSerif-400-italic.woff2', 'SerifItalic'],
  ['/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-SemiBold.ttf', 'Mono600'],
  ['/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBoldItalic.ttf', 'Mono800'],
];
for (const [fp, alias] of FONT_MAP) {
  if (!fs.existsSync(fp)) throw new Error(`Missing font: ${fp}`);
  GlobalFonts.registerFromPath(fp, alias);
}

// ============================================================================
// MATH, AFTER EFFECTS CUBIC-BEZIER SPEED GRAPH & AUDIO TIMEWARP
// ============================================================================
export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const norm = (t, t0, t1) => clamp((t - t0) / Math.max(1e-6, t1 - t0));

export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (u) => ((ax * u + bx) * u + cx) * u;
  const sy = (u) => ((ay * u + by) * u + cy) * u;
  const dx = (u) => (3 * ax * u + 2 * bx) * u + cx;
  return (x) => {
    const t = clamp(x);
    if (t === 0 || t === 1) return t;
    let u = t;
    for (let i = 0; i < 6; i++) {
      const err = sx(u) - t;
      const d = dx(u);
      if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-5) break;
      u = clamp(u - err / d);
    }
    return sy(u);
  };
}

export const AE = {
  expoOut: cubicBezier(0.16, 1.0, 0.3, 1.0),
  quartOut: cubicBezier(0.22, 1.0, 0.36, 1.0),
  whip: cubicBezier(0.78, 0.0, 0.22, 1.0),
  soft: cubicBezier(0.4, 0.0, 0.2, 1.0),
  settle: (x) => {
    const t = clamp(x);
    if (t === 0 || t === 1) return t;
    return 1 - Math.exp(-8.8 * t) * Math.cos(7.2 * t);
  },
};

const ACCUM_PHASE = new Float64Array(ENVELOPE.totalFrames);
{
  let acc = 0;
  for (let i = 0; i < ENVELOPE.totalFrames; i++) {
    acc += (ENVELOPE.pace[i] || 0.72) / FPS;
    ACCUM_PHASE[i] = acc;
  }
}

export function audioAt(t) {
  const f = clamp(Math.floor(t * FPS), 0, ENVELOPE.totalFrames - 1);
  return {
    env: ENVELOPE.env[f] || 0,
    onset: ENVELOPE.onset[f] || 0,
    pace: ENVELOPE.pace[f] || 0.75,
    phase: ACCUM_PHASE[f] || t,
  };
}

// ============================================================================
// PRE-RENDERED MATTE SURFACES & 4,000-WEEK MOSAIC
// ============================================================================
export function createBackdrops() {
  const paper = createCanvas(W, H);
  const pctx = paper.getContext('2d');
  pctx.fillStyle = PAL.paper;
  pctx.fillRect(0, 0, W, H);

  const studio = createCanvas(W, H);
  const sctx = studio.getContext('2d');
  sctx.fillStyle = PAL.studio;
  sctx.fillRect(0, 0, W, H);
  const grad = sctx.createRadialGradient(W * 0.5, H * 0.45, 60, W * 0.5, H * 0.45, 1150);
  grad.addColorStop(0, 'rgba(60, 56, 52, 0.22)');
  grad.addColorStop(1, 'rgba(22, 21, 20, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, W, H);

  // 4,000-Week Mosaic (100x40 crisp matte tiles, borderless)
  const cols = 100;
  const rows = 40;
  const cell = 11;
  const gap = 3;
  const weeks = createCanvas(cols * (cell + gap) - gap, rows * (cell + gap) - gap);
  const wctx = weeks.getContext('2d');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      wctx.fillStyle = idx < 1560 ? PAL.ink : idx < 1612 ? PAL.lilacDeep : '#DDDAD2';
      wctx.beginPath();
      wctx.roundRect(c * (cell + gap), r * (cell + gap), cell, cell, 2.5);
      wctx.fill();
    }
  }

  return { paper, studio, weeks };
}

// ============================================================================
// KINETIC TYPOGRAPHY & BORDERLESS EDITORIAL PRIMITIVES
// ============================================================================
export function measureTight(ctx, text, tracking = -1.2) {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += ctx.measureText(text[i]).width;
    if (i < text.length - 1) w += tracking;
  }
  return w;
}

export function drawText(ctx, text, x, y, opts = {}) {
  const {
    font = '800 64px Geist800',
    tracking = -1.4,
    align = 'left',
    color = PAL.ink,
    alpha = 1,
    scale = 1,
    dx = 0,
    dy = 0,
    rot = 0,
  } = opts;
  if (alpha <= 0.005 || !text) return 0;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.translate(x + dx, y + dy);
  if (rot !== 0) ctx.rotate(rot);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.fillStyle = color;

  const tw = measureTight(ctx, text, tracking);
  let cx = align === 'center' ? -tw * 0.5 : align === 'right' ? -tw : 0;
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cx, 0);
    cx += ctx.measureText(text[i]).width + tracking;
  }
  ctx.restore();
  return tw;
}

export function drawMaskedLine(ctx, text, x, y, prog, opts = {}) {
  const p = AE.expoOut(clamp(prog));
  if (p <= 0.005) return 0;
  const bandH = opts.bandH || 110;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y - bandH * 0.52, W, bandH * 1.04);
  ctx.clip();
  const tw = drawText(ctx, text, x, y, {
    ...opts,
    alpha: (opts.alpha ?? 1) * clamp(p * 1.8),
    dy: (opts.dy ?? 0) + (1 - p) * bandH * 0.6,
  });
  ctx.restore();
  return tw;
}

// Kinetic Mixed Headline (Geist + Instrument Serif Italic + flat marker swipe underneath)
export function drawMixedHeadline(ctx, segments, x, y, prog, opts = {}) {
  const p = AE.expoOut(clamp(prog));
  if (p <= 0.005) return 0;
  const { size = 76, color = PAL.ink, align = 'left', alpha = 1, bandH = size * 1.5 } = opts;

  let totalW = 0;
  const measured = segments.map((seg) => {
    const isSerif = !!seg.serif;
    const f = seg.font || (isSerif ? `italic ${Math.round(size * 1.08)}px SerifItalic` : `800 ${size}px Geist800`);
    const tr = seg.tracking ?? (isSerif ? -0.3 : -size * 0.032);
    ctx.save();
    ctx.font = f;
    const w = measureTight(ctx, seg.text, tr);
    ctx.restore();
    totalW += w;
    return { ...seg, f, tr, w };
  });

  let startX = x;
  if (align === 'center') startX = x - totalW * 0.5;
  if (align === 'right') startX = x - totalW;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y - bandH * 0.55, W, bandH * 1.1);
  ctx.clip();

  let cx = startX;
  const dy = (1 - p) * bandH * 0.58;
  for (const m of measured) {
    if (m.underline && m.hlProg > 0.01) {
      const hp = AE.expoOut(clamp(m.hlProg));
      ctx.save();
      ctx.globalAlpha *= clamp(alpha) * clamp(p * 1.6);
      ctx.fillStyle = m.underline;
      ctx.beginPath();
      ctx.roundRect(cx - 4, y + dy + size * 0.34, Math.max(8, (m.w + 8) * hp), Math.max(6, size * 0.14), 4);
      ctx.fill();
      ctx.restore();
    }
    if (m.highlight && m.hlProg > 0.01) {
      const hp = AE.expoOut(clamp(m.hlProg));
      ctx.save();
      ctx.globalAlpha *= clamp(alpha) * clamp(p * 1.6);
      ctx.fillStyle = m.highlight;
      ctx.beginPath();
      ctx.roundRect(cx - 10, y + dy - size * 0.48, Math.max(12, (m.w + 20) * hp), size * 0.96, 10);
      ctx.fill();
      ctx.restore();
    }
    drawText(ctx, m.text, cx, y + dy, {
      font: m.f,
      tracking: m.tr,
      align: 'left',
      color: m.color || color,
      alpha: alpha * clamp(p * 1.8),
    });
    cx += m.w;
  }
  ctx.restore();
  return totalW;
}

// Borderless Matte Surface (NO outlines, NO drop shadows!)
export function drawMattePanel(ctx, x, y, w, h, fill = PAL.paperWhite, radius = 24, alpha = 1) {
  if (alpha <= 0.005 || w <= 2 || h <= 2) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.restore();
}

export function drawLabelTag(ctx, text, x, y, opts = {}) {
  const {
    font = '600 18px Mono600',
    bg = PAL.paperWarm,
    fg = PAL.inkMid,
    h = 36,
    padX = 16,
    align = 'left',
    alpha = 1,
    scale = 1,
  } = opts;
  if (alpha <= 0.005) return 0;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  const tw = measureTight(ctx, text, 0.2);
  const bw = tw + padX * 2;
  const px = align === 'center' ? x : align === 'right' ? x - bw * 0.5 : x + bw * 0.5;
  ctx.translate(px, y);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(-bw * 0.5, -h * 0.5, bw, h, h * 0.5);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  let tx = -tw * 0.5;
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], tx, 1);
    tx += ctx.measureText(text[i]).width + 0.2;
  }
  ctx.restore();
  return bw;
}

export function drawCheckDot(ctx, cx, cy, r, prog, fillCol = PAL.sage, tickCol = PAL.ink, ringCol = '#C6C2BA') {
  const p = clamp(prog);
  ctx.save();
  if (p < 0.05) {
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const sp = AE.settle(clamp(p * 1.8));
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.arc(cx, cy, r * lerp(0.4, 1, sp), 0, Math.PI * 2);
    ctx.fill();

    const tp = clamp((p - 0.25) / 0.75);
    if (tp > 0) {
      ctx.strokeStyle = tickCol;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const x1 = cx - r * 0.36;
      const y1 = cy + r * 0.04;
      const x2 = cx - r * 0.06;
      const y2 = cy + r * 0.34;
      const x3 = cx + r * 0.42;
      const y3 = cy - r * 0.30;
      ctx.moveTo(x1, y1);
      if (tp < 0.45) {
        const u = tp / 0.45;
        ctx.lineTo(lerp(x1, x2, u), lerp(y1, y2, u));
      } else {
        const u = (tp - 0.45) / 0.55;
        ctx.lineTo(x2, y2);
        ctx.lineTo(lerp(x2, x3, u), lerp(y2, y3, u));
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawMinimalClock(ctx, cx, cy, r, hourDeg, minDeg, ringCol = PAL.ink, handCol = PAL.ink) {
  ctx.save();
  ctx.strokeStyle = ringCol;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = handCol;
  ctx.lineCap = 'round';
  const ha = ((hourDeg - 90) * Math.PI) / 180;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ha) * (r * 0.48), cy + Math.sin(ha) * (r * 0.48));
  ctx.stroke();

  const ma = ((minDeg - 90) * Math.PI) / 180;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ma) * (r * 0.72), cy + Math.sin(ma) * (r * 0.72));
  ctx.stroke();

  ctx.fillStyle = handCol;
  ctx.beginPath();
  ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCleanArrow(ctx, x1, y1, x2, y2, prog = 1, color = PAL.ink, lw = 2.8) {
  const p = AE.expoOut(clamp(prog));
  if (p <= 0.01) return;
  const cx = lerp(x1, x2, p);
  const cy = lerp(y1, y2, p);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(cx, cy);
  ctx.stroke();
  if (p > 0.2) {
    const hs = 11 * Math.min(1, p * 1.4);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - hs * Math.cos(ang - 0.44), cy - hs * Math.sin(ang - 0.44));
    ctx.lineTo(cx - hs * Math.cos(ang + 0.44), cy - hs * Math.sin(ang + 0.44));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Minimalist Top Editorial Chapter Hairline (replaces noisy boxed headers)
export function drawEditorialHeader(ctx, chapterNum, label, l, dur, onDark = false, accent = PAL.lilacDeep) {
  const alpha = AE.expoOut(norm(l, 0, 0.55));
  ctx.save();
  ctx.globalAlpha = alpha;
  const trackCol = onDark ? 'rgba(245,244,240,0.10)' : 'rgba(23,22,21,0.08)';
  ctx.fillStyle = trackCol;
  ctx.fillRect(110, 42, 1700, 2.5);
  ctx.fillStyle = accent;
  ctx.fillRect(110, 42, 1700 * clamp(l / Math.max(1, dur)), 2.5);

  drawText(ctx, `${chapterNum}  /  ${label}`, 110, 74, {
    font: '600 17px Mono600',
    tracking: 0.8,
    color: onDark ? PAL.lightMute : PAL.inkMute,
  });
  ctx.restore();
}

export function beginLayer(ctx, scale = 1, tx = 0, ty = 0) {
  ctx.save();
  ctx.translate(W * 0.5 + tx, H * 0.5 + ty);
  ctx.scale(scale, scale);
  ctx.translate(-W * 0.5, -H * 0.5);
}
export function endLayer(ctx) {
  ctx.restore();
}
