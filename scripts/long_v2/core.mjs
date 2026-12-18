/**
 * Shinta × After Effects Motion Engine Core (1920×1080 @ 24fps)
 * - Color tokens inspired by shinta.framer.media (warm stone paper, espresso dark, lilac/mint/pink/amber pops)
 * - Exact cubic-bezier speed-graph solver + spring overshoot physics
 * - Real-time audio-envelope pacing & beat reactivity from voice_clean.wav
 * - Pure flat 2D editorial typography (Geist + Instrument Serif Italic + JetBrains Mono)
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';

export const W = 1920;
export const H = 1080;
export const FPS = 24;
export const TOTAL_FRAMES = 11160; // 465.000s

export const TIMINGS = JSON.parse(fs.readFileSync('tmp_long/scene_timings.json', 'utf8'));
export const S = Object.fromEntries(TIMINGS.scenes.map((s) => [s.scene, s]));
export const ENVELOPE = JSON.parse(fs.readFileSync('tmp_long/audio_envelope.json', 'utf8'));

// ============================================================================
// SHINTA COLOR SYSTEM
// ============================================================================
export const PAL = {
  // Light editorial stone surfaces
  stoneBg: '#F4F4F3',
  stoneSoft: '#EAE8E4',
  stoneCard: '#FFFFFF',
  stoneBorder: '#D0CAC6',
  stoneTrack: '#E7E5E4',

  // Dark warm espresso studio surfaces
  ink: '#1C1917',
  inkMid: '#44403C',
  inkMute: '#78716C',
  darkBg: '#1C1917',
  darkCard: '#26221F',
  darkCardAlt: '#2E2925',
  darkBorder: '#3E3833',
  lightText: '#F4F4F3',
  lightSoft: '#D6D3D1',
  lightMute: '#A8A29E',

  // Curated Shinta accent colors
  lilac: '#AA94FF',
  lilacSoft: '#EAE4FF',
  lilacDeep: '#563EC9',

  mint: '#9EF483',
  mintSoft: '#E3FCE0',
  mintDeep: '#156E39',

  pink: '#FFA8F2',
  pinkSoft: '#FFE8FB',
  plum: '#AC459D',

  amber: '#FFA952',
  amberSoft: '#FFF0DD',
  amberDeep: '#B45309',

  white: '#FFFFFF',
};

// ============================================================================
// FONT REGISTRATION (Geist + Instrument Serif + JetBrains Mono)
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
// MATH, CUBIC-BEZIER SPEED GRAPH & SPRING PHYSICS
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
  const sampleX = (u) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u) => (3 * ax * u + 2 * bx) * u + cx;
  return (x) => {
    const t = clamp(x);
    if (t === 0 || t === 1) return t;
    let u = t;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(u) - t;
      const dx = sampleDX(u);
      if (Math.abs(err) < 1e-5) break;
      if (Math.abs(dx) < 1e-5) break;
      u = clamp(u - err / dx);
    }
    return sampleY(u);
  };
}

export const AE = {
  expoOut: cubicBezier(0.16, 1.0, 0.3, 1.0),
  quartOut: cubicBezier(0.22, 1.0, 0.36, 1.0),
  snapInOut: cubicBezier(0.76, 0.0, 0.24, 1.0),
  softGlide: cubicBezier(0.33, 1.0, 0.68, 1.0),
  anticipate: (x) => {
    const t = clamp(x);
    if (t === 0 || t === 1) return t;
    return 1 - Math.exp(-7.5 * t) * (Math.cos(6.8 * t) + 0.45 * Math.sin(6.8 * t));
  },
  springPop: (x) => {
    const t = clamp(x);
    if (t === 0 || t === 1) return t;
    return 1 - Math.exp(-9.0 * t) * Math.cos(8.5 * t);
  },
};

// Precompute accumulated audio-driven phase so motion visibly rides voice pacing
const ACCUM_PHASE = new Float64Array(ENVELOPE.totalFrames);
{
  let acc = 0;
  for (let i = 0; i < ENVELOPE.totalFrames; i++) {
    acc += (ENVELOPE.pace[i] || 0.75) / FPS;
    ACCUM_PHASE[i] = acc;
  }
}

export function audioAt(t) {
  const f = clamp(Math.floor(t * FPS), 0, ENVELOPE.totalFrames - 1);
  return {
    env: ENVELOPE.env[f] || 0,
    onset: ENVELOPE.onset[f] || 0,
    pace: ENVELOPE.pace[f] || 0.8,
    phase: ACCUM_PHASE[f] || t,
  };
}

// ============================================================================
// PRE-RENDERED BACKDROPS & ARCHITECTURAL SURFACES
// ============================================================================
export function createBackdrops() {
  // 1. Stone Paper (#F4F4F3) with clean Swiss architectural grid hairlines (zero AI sunbeams!)
  const stone = createCanvas(W, H);
  const sctx = stone.getContext('2d');
  sctx.fillStyle = PAL.stoneBg;
  sctx.fillRect(0, 0, W, H);
  sctx.strokeStyle = 'rgba(28, 25, 23, 0.042)';
  sctx.lineWidth = 1;
  sctx.beginPath();
  for (let x = 120; x < W; x += 120) {
    sctx.moveTo(x, 0);
    sctx.lineTo(x, H);
  }
  for (let y = 120; y < H; y += 120) {
    sctx.moveTo(0, y);
    sctx.lineTo(W, y);
  }
  sctx.stroke();

  // 2. Espresso Dark Studio (#1C1917) with subtle radial depth & fine grid
  const dark = createCanvas(W, H);
  const dctx = dark.getContext('2d');
  dctx.fillStyle = PAL.darkBg;
  dctx.fillRect(0, 0, W, H);
  const rad = dctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.45, 1100);
  rad.addColorStop(0, 'rgba(68, 64, 60, 0.24)');
  rad.addColorStop(1, 'rgba(28, 25, 23, 0)');
  dctx.fillStyle = rad;
  dctx.fillRect(0, 0, W, H);
  dctx.strokeStyle = 'rgba(244, 244, 243, 0.045)';
  dctx.lineWidth = 1;
  dctx.beginPath();
  for (let x = 120; x < W; x += 120) {
    dctx.moveTo(x, 0);
    dctx.lineTo(x, H);
  }
  for (let y = 120; y < H; y += 120) {
    dctx.moveTo(0, y);
    dctx.lineTo(W, y);
  }
  dctx.stroke();

  // 3. 4,000-Week Shinta Mosaic Sprite (100 cols × 40 rows = 4,000 weeks)
  const cols = 100;
  const rows = 40;
  const cell = 11;
  const gap = 3;
  const gw = cols * (cell + gap) - gap;
  const gh = rows * (cell + gap) - gap;
  const weeks = createCanvas(gw, gh);
  const wctx = weeks.getContext('2d');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const x = c * (cell + gap);
      const y = r * (cell + gap);
      wctx.fillStyle = idx < 1560 ? PAL.ink : idx < 1612 ? PAL.lilac : '#DEDAD5';
      wctx.beginPath();
      wctx.roundRect(x, y, cell, cell, 3);
      wctx.fill();
    }
  }

  return { stone, dark, weeks };
}

// ============================================================================
// EDITORIAL TYPOGRAPHY & SHINTA PRIMITIVES (ZERO 3D, ZERO STAR GLINTS)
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

export function drawMaskedText(ctx, text, x, y, prog, opts = {}) {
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
    dy: (opts.dy ?? 0) + (1 - p) * bandH * 0.58,
  });
  ctx.restore();
  return tw;
}

// Mixed Geist + Instrument Serif Italic headline on one aligned baseline
export function drawEditorialLine(ctx, segments, x, y, prog, opts = {}) {
  const p = AE.expoOut(clamp(prog));
  if (p <= 0.005) return 0;
  const { size = 76, color = PAL.ink, align = 'left', alpha = 1, bandH = size * 1.45 } = opts;

  // Measure segments first
  let totalW = 0;
  const measured = segments.map((seg) => {
    const isSerif = !!seg.serif;
    const f = seg.font || (isSerif ? `italic ${Math.round(size * 1.08)}px SerifItalic` : `800 ${size}px Geist800`);
    const tr = seg.tracking ?? (isSerif ? -0.4 : -size * 0.032);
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
  const dy = (1 - p) * bandH * 0.55;
  for (const m of measured) {
    if (m.highlight && m.hlProg > 0.01) {
      const hp = AE.expoOut(clamp(m.hlProg));
      ctx.save();
      ctx.globalAlpha *= clamp(alpha) * clamp(p * 1.6);
      ctx.fillStyle = m.highlight;
      ctx.beginPath();
      ctx.roundRect(cx - 10, y + dy - size * 0.52, (m.w + 20) * hp, size * 1.04, 14);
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

export function drawHighlighter(ctx, x, y, w, h, prog, color = PAL.mint, alpha = 1, radius = 12) {
  const p = AE.expoOut(clamp(prog));
  if (p <= 0.005) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(radius * 2, w * p), h, radius);
  ctx.fill();
  ctx.restore();
}

export function drawShintaCard(ctx, x, y, w, h, opts = {}) {
  const {
    radius = 28,
    fill = PAL.stoneCard,
    border = PAL.stoneBorder,
    borderW = 2,
    alpha = 1,
    offsetShadow = 0, // crisp graphic offset if desired, never blurry AI shadow
    shadowCol = PAL.ink,
  } = opts;
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  if (offsetShadow > 0) {
    ctx.fillStyle = shadowCol;
    ctx.beginPath();
    ctx.roundRect(x + offsetShadow, y + offsetShadow, w, h, radius);
    ctx.fill();
  }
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

export function drawStickerBadge(ctx, text, cx, cy, opts = {}) {
  const {
    font = '700 20px Geist700',
    bg = PAL.lilac,
    fg = PAL.ink,
    border = null,
    padX = 22,
    h = 44,
    rot = 0,
    scale = 1,
    alpha = 1,
    align = 'center',
  } = opts;
  if (alpha <= 0.005) return 0;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  const tw = measureTight(ctx, text, -0.3);
  const bw = tw + padX * 2;
  const pivotX = align === 'left' ? cx + bw * 0.5 : align === 'right' ? cx - bw * 0.5 : cx;

  ctx.translate(pivotX, cy);
  if (rot !== 0) ctx.rotate(rot);
  if (scale !== 1) ctx.scale(scale, scale);

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(-bw * 0.5, -h * 0.5, bw, h, h * 0.5);
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  let tx = -tw * 0.5;
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], tx, 1);
    tx += ctx.measureText(text[i]).width - 0.3;
  }
  ctx.restore();
  return bw;
}

// ============================================================================
// VECTOR ILLUSTRATIONS & EDITORIAL MOTION GRAPHIC WIDGETS
// ============================================================================
export function drawCheckMark(ctx, cx, cy, r, prog, fillCol = PAL.mint, inkCol = PAL.ink) {
  const p = clamp(prog);
  ctx.save();
  ctx.strokeStyle = p > 0.05 ? inkCol : '#B8B2AC';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  if (p > 0.04) {
    const fp = clamp(p * 2.2);
    ctx.fillStyle = fillCol;
    ctx.globalAlpha *= fp;
    ctx.beginPath();
    ctx.arc(cx, cy, r * lerp(0.5, 1, AE.springPop(fp)), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 2;
    ctx.stroke();

    const tp = clamp((p - 0.25) / 0.75);
    if (tp > 0) {
      ctx.strokeStyle = inkCol;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const x1 = cx - r * 0.38;
      const y1 = cy + r * 0.04;
      const x2 = cx - r * 0.08;
      const y2 = cy + r * 0.36;
      const x3 = cx + r * 0.44;
      const y3 = cy - r * 0.32;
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

export function drawClock(ctx, cx, cy, r, hourDeg, minDeg, ringCol = PAL.ink, fillCol = PAL.white, handCol = PAL.ink) {
  ctx.save();
  ctx.fillStyle = fillCol;
  ctx.strokeStyle = ringCol;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r * 0.72), cy + Math.sin(a) * (r * 0.72));
    ctx.lineTo(cx + Math.cos(a) * (r * 0.86), cy + Math.sin(a) * (r * 0.86));
    ctx.stroke();
  }

  ctx.strokeStyle = handCol;
  ctx.lineCap = 'round';
  const ha = ((hourDeg - 90) * Math.PI) / 180;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ha) * (r * 0.46), cy + Math.sin(ha) * (r * 0.46));
  ctx.stroke();

  const ma = ((minDeg - 90) * Math.PI) / 180;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ma) * (r * 0.68), cy + Math.sin(ma) * (r * 0.68));
  ctx.stroke();

  ctx.fillStyle = handCol;
  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Rotating minimal geometric pinwheel/asterisk (pure Shinta editorial flair — zero sparkles)
export function drawGeometricAsterisk(ctx, cx, cy, r, rot, color = PAL.lilac, blades = 6, alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(4, r * 0.28);
  ctx.lineCap = 'round';
  for (let i = 0; i < blades; i++) {
    const a = (i * Math.PI) / blades;
    ctx.beginPath();
    ctx.moveTo(-Math.cos(a) * r, -Math.sin(a) * r);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawArrow(ctx, x1, y1, x2, y2, prog = 1, color = PAL.ink, lw = 3.2) {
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
    const hs = 12 * Math.min(1, p * 1.4);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - hs * Math.cos(ang - 0.45), cy - hs * Math.sin(ang - 0.45));
    ctx.lineTo(cx - hs * Math.cos(ang + 0.45), cy - hs * Math.sin(ang + 0.45));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Top clean chapter navigation hairline + sticker (zero telemetry clutter)
export function drawChapterHeader(ctx, num, label, l, dur, onDark = false, accent = PAL.lilac) {
  const enter = AE.expoOut(norm(l, 0, 0.6));
  ctx.save();
  ctx.globalAlpha = enter;

  // Sleek 4px progress bar at top edge
  ctx.fillStyle = onDark ? 'rgba(244,244,243,0.12)' : 'rgba(28,25,23,0.08)';
  ctx.beginPath();
  ctx.roundRect(100, 34, 1720, 4, 2);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(100, 34, Math.max(8, 1720 * clamp(l / Math.max(1, dur))), 4, 2);
  ctx.fill();

  // Chapter Pill
  drawStickerBadge(ctx, `${num} · ${label}`, 100, 74, {
    font: '700 17px Geist700',
    bg: onDark ? PAL.darkCardAlt : PAL.white,
    fg: onDark ? PAL.lightText : PAL.ink,
    border: onDark ? PAL.darkBorder : PAL.stoneBorder,
    h: 36,
    padX: 18,
    align: 'left',
  });
  ctx.restore();
}

// Subtle Camera Transform Rig (slow organic push-in + gentle speech-energy breathing)
export function beginCamera(ctx, scale = 1, tx = 0, ty = 0) {
  ctx.save();
  ctx.translate(W * 0.5 + tx, H * 0.5 + ty);
  ctx.scale(scale, scale);
  ctx.translate(-W * 0.5, -H * 0.5);
}
export function endCamera(ctx) {
  ctx.restore();
}
