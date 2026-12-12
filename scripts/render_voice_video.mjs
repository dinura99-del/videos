#!/usr/bin/env node
/**
 * WHY YOU HATE YOUR RECORDED VOICE — PROMPT-MOTION MINIMAL + LUMINOUS COBALT GRADIENT (v3)
 * 1080×1920 @ 24fps | 1,074 frames (44.75s)
 *
 * Inspired directly by prompt-motion.com (twoclipping-5cba86 / 221cab / 6dd14e) & made_by_mia_costco_final.mp4:
 *   - ONE refined luminous gradient accent: Sky-to-Royal-Cobalt (#38BDF8 -> #2563EB -> #1D4ED8)
 *   - Paired strictly with Pure Obsidian Ink (#111318), Graphite Slate (#334155), & Sunlit Pearl (#F8FAFC -> #E8EEF6)
 *   - ZERO clashy multi-color gradients, ZERO AI-tool orange/teal/pink, ZERO shockwave rings, ZERO camera shake
 *   - Continuous UI shape-morphing (Voice Note pill -> Player waveform -> Verdict pill)
 *   - Masked hairline typography reveals (Inter + Noto Serif Display Italic)
 *   - Critically damped smooth springs & iris/match-cut transitions
 */
import { createCanvas, GlobalFonts, ImageData } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 1080;
const H = 1920;
const FPS = 24;
const TOTAL_FRAMES = 1074;
const FRAME_BYTES = W * H * 4;
const BENCH_ONLY = process.argv.includes('--bench');

const RAW_VIDEO = 'tmp_voice/raw_video.mp4';
const AUDIO_WAV = 'tmp_voice/audio_final.wav';
const OUT_MP4 = 'public/assets/made_by_mia_voice_final.mp4';

// ============================================================================
// REFINED SINGLE-ACCENT LUMINOUS COBALT + OBSIDIAN INK + SUNLIT PEARL PALETTE
// ============================================================================
const COL = {
  bgTop: '#F8FAFC',
  bgMid: '#F1F5F9',
  bgBot: '#E8EEF6',

  ink: '#111318',
  slate: '#334155',
  inkSoft: '#525C6E',
  inkMute: '#8B95A8',
  white: '#FFFFFF',

  sky: '#38BDF8',
  blue: '#3B82F6',
  cobalt: '#2563EB',
  cobaltDark: '#1D4ED8',
  cobaltDeep: '#0F2568',
  iceTint: '#EFF6FF',
};

const AROLL_Y = 1125;

// ============================================================================
// INTER + NOTO SERIF DISPLAY ITALIC FONTS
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
// CRITICALLY DAMPED SPRINGS & EASING (ZERO BOUNCY CARTOON EASING)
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
// Closed-form critically damped spring with subtle ~4% studio settle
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

function makeCobaltGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, COL.sky);
  g.addColorStop(0.42, COL.blue);
  g.addColorStop(1, COL.cobaltDark);
  return g;
}

function makeInkGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#1E2430');
  g.addColorStop(1, COL.ink);
  return g;
}

// ============================================================================
// SUNLIT STUDIO BACKDROP + RADIAL FADED MICRO-GRID HALO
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

  // Soft natural diagonal studio window-light rays (delicate & luminous)
  ctx.save();
  ctx.translate(W * 0.5, H * 0.48);
  ctx.rotate(-0.62);
  const bands = [
    [-920, 290, 'rgba(15, 23, 42, 0.036)'],
    [-460, 260, 'rgba(255, 255, 255, 0.72)'],
    [-40, 210, 'rgba(15, 23, 42, 0.032)'],
    [320, 310, 'rgba(255, 255, 255, 0.62)'],
    [760, 300, 'rgba(15, 23, 42, 0.036)'],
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

  // Ultra-fine static studio paper grain
  const rng = mulberry32(202612);
  const tile = createCanvas(256, 256);
  const tctx = tile.getContext('2d');
  const td = tctx.createImageData(256, 256);
  for (let i = 0; i < td.data.length; i += 4) {
    const v = 128 + (rng() - 0.5) * 24;
    td.data[i] = v;
    td.data[i + 1] = v;
    td.data[i + 2] = v;
    td.data[i + 3] = 7;
  }
  tctx.putImageData(td, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  return cv;
}

const microGridHalo = (() => {
  const size = 720;
  const step = 48;
  const cv = createCanvas(size, size);
  const gctx = cv.getContext('2d');
  gctx.strokeStyle = 'rgba(17, 19, 24, 0.09)';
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
// PROMPT-MOTION MASKED TYPE, GRADIENT RIBBONS & GLOSSY HERO TEXT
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

  if (shadow === 'aroll') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
  } else if (shadow === 'sunlit') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 14;
  } else if (shadow === 'soft') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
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

// Prompt-Motion signature: Typography rises cleanly from an invisible horizontal mask line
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

// Crisp Ribbon Bar (either Luminous Cobalt Gradient OR Pure Obsidian Ink)
function drawRibbonText(ctx, text, cx, cy, fontSize, progress, opts = {}) {
  const {
    padX = 26,
    padY = 11,
    tracking = -fontSize * 0.045,
    onLight = true,
    alpha = 1,
    tone = 'cobalt', // 'cobalt' | 'ink'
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
  ctx.shadowColor = onLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = onLight ? 28 : 22;
  ctx.shadowOffsetX = onLight ? 8 : 0;
  ctx.shadowOffsetY = onLight ? 18 : 10;
  ctx.fillStyle = tone === 'ink' ? makeInkGrad(ctx, x0, y0, x0, y0 + bh) : makeCobaltGrad(ctx, x0, y0, x0 + bw, y0 + bh);
  ctx.fillRect(x0, y0, bw * sweep, bh);
  ctx.restore();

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

// Glossy Extruded Cobalt Hero Stat / Word with Corner Specular Glint
function drawExtrudedHeroText(ctx, text, cx, cy, fontSize, progress, opts = {}) {
  const { tracking = -fontSize * 0.05, onLight = true, depth = 9, glintPhase = -1, alpha = 1 } = opts;
  if (progress <= 0.01 || alpha <= 0.005) return;
  const sc = lerp(0.86, 1.0, springSettle(progress));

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

  ctx.save();
  ctx.shadowColor = onLight ? 'rgba(15, 28, 60, 0.28)' : 'rgba(37, 99, 235, 0.52)';
  ctx.shadowBlur = onLight ? 36 : 38;
  ctx.shadowOffsetX = onLight ? 10 : 0;
  ctx.shadowOffsetY = onLight ? 22 : 8;
  paintStr(depth * 0.45, depth, COL.cobaltDeep);
  ctx.restore();

  for (let d = depth; d >= 1; d--) {
    paintStr(d * 0.42, d * 0.9, '#102C7A');
  }

  const fg = ctx.createLinearGradient(0, -fontSize * 0.5, 0, fontSize * 0.5);
  if (onLight) {
    fg.addColorStop(0, COL.sky);
    fg.addColorStop(0.45, COL.cobalt);
    fg.addColorStop(0.85, COL.cobaltDark);
    fg.addColorStop(1, '#102D7A');
  } else {
    fg.addColorStop(0, '#93C5FD');
    fg.addColorStop(0.35, COL.blue);
    fg.addColorStop(0.75, COL.cobalt);
    fg.addColorStop(1, COL.cobaltDark);
  }
  paintStr(0, 0, fg);

  if (glintPhase > 0 && glintPhase < 1) {
    const gx = startX + tw * lerp(0.18, 0.88, glintPhase);
    const gy = -fontSize * 0.34;
    const gs = Math.sin(glintPhase * Math.PI) * 32;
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

function drawPointerArrow(ctx, cx, cy, size, angleRad, progress, color = COL.sky) {
  if (progress <= 0.01) return;
  const s = springSettle(progress);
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

function drawSlash(ctx, x0, y0, x1, y1, progress, color = COL.cobalt, width = 12) {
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

function drawFloatingCheck(ctx, cx, cy, r, p) {
  if (p <= 0.02) return;
  const sc = springSettle(clamp(p * 1.25));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(37, 99, 235, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = makeCobaltGrad(ctx, 0, -r, 0, r);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const chk = easeOutCubic(clamp((p - 0.18) / 0.62));
  if (chk > 0.01) {
    ctx.strokeStyle = COL.white;
    ctx.lineWidth = Math.max(4, r * 0.18);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const a = [-r * 0.38, r * 0.03];
    const b = [-r * 0.09, r * 0.32];
    const c = [r * 0.42, -r * 0.26];
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    if (chk < 0.42) {
      const u = chk / 0.42;
      ctx.lineTo(lerp(a[0], b[0], u), lerp(a[1], b[1], u));
    } else {
      const u = (chk - 0.42) / 0.58;
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(lerp(b[0], c[0], u), lerp(b[1], c[1], u));
    }
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// A-ROLL PRESENTER RENDERER
// ============================================================================
function drawPresenterFrame(ctx, presenterCanvas, zoom = 1.0, syBias = 0.36) {
  ctx.fillStyle = COL.ink;
  ctx.fillRect(0, 0, W, H);
  const sw = W / zoom;
  const sh = H / zoom;
  const sx = (W - sw) * 0.50;
  const sy = (H - sh) * syBias;
  ctx.drawImage(presenterCanvas, sx, sy, sw, sh, 0, 0, W, H);

  const g = ctx.createLinearGradient(0, AROLL_Y - 240, 0, AROLL_Y + 260);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.45)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, AROLL_Y - 240, W, 500);
}

// ============================================================================
// SCENES (PROMPT-MOTION CONTINUOUS MORPHING + ONE COHESIVE COBALT PALETTE)
// ============================================================================

// A-ROLL 1 (0.00..3.40s): "You have never actually heard your own real voice"
function renderAroll1(ctx, t, presenterCanvas) {
  const z = lerp(1.12, 1.20, norm(t, 0.00, 3.40));
  drawPresenterFrame(ctx, presenterCanvas, z, 0.36);

  // Minimal Voice Waveform Indicator top-left
  if (t >= 0.08) {
    const enter = easeOutCubic(norm(t, 0.08, 0.40));
    ctx.save();
    ctx.globalAlpha = enter * 0.92;
    const bars = 16;
    for (let i = 0; i < bars; i++) {
      const h = 12 + Math.abs(Math.sin(t * 11.5 + i * 0.65)) * 40 * Math.sin((i / (bars - 1)) * Math.PI);
      ctx.fillStyle = makeCobaltGrad(ctx, 72 + i * 12, 198 - h / 2, 72 + i * 12, 198 + h / 2);
      ctx.beginPath();
      ctx.roundRect(72 + i * 12, 198 - h / 2, 6, h, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  if (t < 1.85) {
    const out = 1 - easeOutCubic(norm(t, 1.60, 1.85));
    drawMaskedText(ctx, 'You have never', W * 0.5, AROLL_Y - 62, norm(t, 0.08, 0.42), {
      font: '600 44px InterSemiBold',
      tracking: -1.1,
      color: COL.white,
      shadow: 'aroll',
      alpha: out,
      bandH: 72,
    });
    drawMaskedText(ctx, 'actually heard', W * 0.5, AROLL_Y + 18, norm(t, 0.78, 1.15), {
      font: 'italic 700 66px SerifBoldItalic',
      tracking: -0.6,
      color: COL.white,
      shadow: 'aroll',
      alpha: out,
      bandH: 96,
    });
  } else {
    drawMaskedText(ctx, 'your own', W * 0.5, AROLL_Y - 76, norm(t, 1.86, 2.18), {
      font: 'italic 700 50px SerifBoldItalic',
      tracking: -0.5,
      color: COL.white,
      shadow: 'aroll',
      bandH: 76,
    });
    drawRibbonText(ctx, 'real voice', W * 0.5, AROLL_Y + 12, 86, norm(t, 2.26, 2.70), {
      padX: 30,
      padY: 12,
      onLight: false,
      tone: 'cobalt',
    });
    drawPointerArrow(ctx, W * 0.5 - 196, AROLL_Y + 100, 34, -0.32, norm(t, 2.55, 2.90), COL.sky);
  }
}

// CUTAWAY 1 (3.40..8.58s): Prompt-Motion Continuous Morph (Pill -> Player -> Slashed Verdict)
function renderCutaway1(ctx, sunlitBg, t) {
  const lt = t - 3.40;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.08, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 360, 860 - 360);
  ctx.restore();

  // Top masked editorial typography
  drawMaskedText(ctx, 'Every voice note you send', W * 0.5, 420, norm(lt, 0.06, 0.44), {
    font: '600 40px InterSemiBold',
    tracking: -1.0,
    color: COL.inkSoft,
    bandH: 64,
  });

  if (lt < 3.92) {
    const outA = 1 - easeOutCubic(norm(lt, 3.62, 3.90));
    drawMaskedText(ctx, '“Wait—is that me?”', W * 0.5, 514, norm(lt, 0.22, 0.62), {
      font: 'italic 700 72px SerifBoldItalic',
      tracking: -1.2,
      color: COL.ink,
      shadow: 'sunlit',
      alpha: outA,
      bandH: 108,
    });
    drawSlash(ctx, 210, 522, W - 210, 504, norm(lt, 3.15, 3.55), COL.cobalt, 12);
  } else {
    drawRibbonText(ctx, 'Instant cringe', W * 0.5, 514, 78, norm(lt, 3.90, 4.34), {
      padX: 34,
      padY: 14,
      onLight: true,
      tone: 'ink',
    });
  }

  // CONTINUOUS SHAPE MORPHING ELEMENT (Prompt Motion twoclipping-5cba86 pattern!)
  // Phase A (lt 0..0.85): Compact floating white button pill (280x96, r=48)
  // Phase B (lt 0.85..3.70): Morphs smoothly into wide audio player (890x152, r=76) with active bars
  // Phase C (lt 3.70..5.18): Morphs cleanly into sleek Obsidian comparison bar (820x132, r=36)
  const expandP = springSettle(norm(lt, 0.35, 1.05));
  const collapseP = easeInOutCubic(norm(lt, 3.75, 4.45));
  const playProg = easeInOutCubic(norm(lt, 1.25, 3.60));

  const pw = collapseP < 0.01 ? lerp(280, 900, expandP) : lerp(900, 820, collapseP);
  const ph = collapseP < 0.01 ? lerp(94, 152, expandP) : lerp(152, 136, collapseP);
  const pr = collapseP < 0.01 ? lerp(47, 76, expandP) : lerp(76, 36, collapseP);
  const px = (W - pw) * 0.5;
  const py = 860 - ph * 0.5;

  const enterA = easeOutCubic(norm(lt, 0.06, 0.36));
  ctx.save();
  ctx.globalAlpha = enterA;
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = collapseP > 0.5 ? COL.ink : COL.white;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, pr);
  ctx.fill();
  ctx.restore();

  // Content inside the single morphing shape (crossfaded cleanly inside clip)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, pr);
  ctx.clip();

  // State 1 label ("Voice Note") fades out as pill expands
  const labelA = 1 - clamp(expandP * 2.2);
  if (labelA > 0.01) {
    drawTight(ctx, 'Voice Note', W * 0.5 + 18, 860, {
      font: '700 28px InterBold',
      tracking: -0.6,
      color: COL.ink,
      alpha: enterA * labelA,
    });
    ctx.save();
    ctx.globalAlpha = enterA * labelA;
    ctx.fillStyle = makeCobaltGrad(ctx, px + 30, 842, px + 66, 878);
    ctx.beginPath();
    ctx.arc(px + 48, 860, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // State 2 Waveform Player (visible when expanded, fades cleanly as collapse starts)
  const playerA = clamp((expandP - 0.35) * 2.0) * (1 - clamp(collapseP * 2.2));
  if (playerA > 0.01) {
    ctx.save();
    ctx.globalAlpha = playerA;
    const pbx = px + 84;
    const pby = 860;
    ctx.fillStyle = makeCobaltGrad(ctx, pbx - 40, pby - 40, pbx + 40, pby + 40);
    ctx.beginPath();
    ctx.arc(pbx, pby, 40, 0, Math.PI * 2);
    ctx.fill();

    // Morphing Play -> Pause icon
    ctx.fillStyle = COL.white;
    if (playProg > 0.04 && playProg < 0.96) {
      ctx.beginPath();
      ctx.roundRect(pbx - 11, pby - 14, 7, 28, 3.5);
      ctx.roundRect(pbx + 4, pby - 14, 7, 28, 3.5);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pbx - 8, pby - 14);
      ctx.lineTo(pbx + 14, pby);
      ctx.lineTo(pbx - 8, pby + 14);
      ctx.closePath();
      ctx.fill();
    }

    const numBars = 28;
    const barX0 = px + 154;
    const barStep = 21;
    const baseH = [24, 38, 60, 44, 76, 52, 34, 68, 86, 56, 40, 78, 62, 38, 70, 90, 54, 42, 74, 48, 32, 66, 82, 50, 36, 58, 44, 28];
    for (let i = 0; i < numBars; i++) {
      const active = i / (numBars - 1) <= playProg;
      const bx = barX0 + i * barStep;
      const bh = clamp(baseH[i] + Math.sin(i * 0.7 + lt * 5) * 7, 16, 98);
      ctx.fillStyle = active ? makeCobaltGrad(ctx, bx, pby - bh / 2, bx + 9, pby + bh / 2) : 'rgba(100, 116, 139, 0.25)';
      ctx.beginPath();
      ctx.roundRect(bx, pby - bh / 2, 9, bh, 4.5);
      ctx.fill();
    }

    const secVal = Math.round(playProg * 6);
    drawTight(ctx, `0:0${secVal}`, px + pw - 42, pby, {
      font: '700 24px InterBold',
      align: 'right',
      color: COL.cobalt,
    });
    ctx.restore();
  }

  // State 3 Collapsed Obsidian Verdict inside the same morphing shape
  const verdictA = clamp((collapseP - 0.55) * 2.4);
  if (verdictA > 0.01) {
    drawTight(ctx, 'Air sound only  —  no skull bass', W * 0.5, 860, {
      font: '700 34px InterBold',
      tracking: -0.9,
      color: COL.white,
      alpha: verdictA,
    });
  }
  ctx.restore();

  // Clean Lower Comparison floating on Sunlit Paper
  const cmpA = easeOutCubic(norm(lt, 0.85, 1.35));
  drawTight(ctx, 'Inside your head', 300, 1130, {
    font: 'italic 600 30px SerifItalic',
    color: COL.inkSoft,
    alpha: cmpA,
  });
  drawTight(ctx, 'Deep & warm', 300, 1184, {
    font: '800 42px InterExtraBold',
    tracking: -1.4,
    color: COL.ink,
    alpha: cmpA,
  });

  ctx.save();
  ctx.globalAlpha = cmpA;
  ctx.fillStyle = 'rgba(17, 19, 24, 0.14)';
  ctx.fillRect(W * 0.5 - 1, 1110, 2, 98);
  ctx.restore();

  drawTight(ctx, 'Recorded note', W - 300, 1130, {
    font: 'italic 600 30px SerifItalic',
    color: COL.inkSoft,
    alpha: cmpA,
  });
  drawTight(ctx, collapseP > 0.4 ? 'Thin & bright' : 'Air only', W - 300, 1184, {
    font: '800 42px InterExtraBold',
    tracking: -1.4,
    color: makeCobaltGrad(ctx, W - 420, 1164, W - 180, 1204),
    alpha: cmpA,
  });
}

// A-ROLL 2 (8.58..11.85s): "When you talk, sound reaches your ears two ways:"
function renderAroll2(ctx, t, presenterCanvas) {
  const z = lerp(1.12, 1.20, norm(t, 8.58, 11.85));
  drawPresenterFrame(ctx, presenterCanvas, z, 0.36);

  if (t < 10.65) {
    const out = 1 - easeOutCubic(norm(t, 10.40, 10.65));
    drawMaskedText(ctx, 'When you talk,', W * 0.5, AROLL_Y - 62, norm(t, 8.62, 8.95), {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.white,
      shadow: 'aroll',
      alpha: out,
      bandH: 70,
    });
    drawMaskedText(ctx, 'sound reaches your ears', W * 0.5, AROLL_Y + 18, norm(t, 9.68, 10.05), {
      font: 'italic 700 54px SerifBoldItalic',
      tracking: -0.5,
      color: COL.white,
      shadow: 'aroll',
      alpha: out,
      bandH: 84,
    });
  } else {
    drawRibbonText(ctx, 'two ways:', W * 0.5, AROLL_Y, 90, norm(t, 10.75, 11.18), {
      padX: 34,
      padY: 14,
      onLight: false,
      tone: 'cobalt',
    });
    drawPointerArrow(ctx, W * 0.5 - 230, AROLL_Y, 38, 0, norm(t, 11.10, 11.42), COL.sky);
  }
}

// CUTAWAY 2 (11.85..17.00s): Sunlit Dual Acoustic Pathways (Obsidian Ink vs Cobalt Gradient)
function renderCutaway2(ctx, sunlitBg, t) {
  const lt = t - 11.85;
  ctx.drawImage(sunlitBg, 0, 0);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.08, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 360, 560 - 360);
  ctx.globalAlpha = easeOutCubic(norm(lt, 1.35, 1.95));
  ctx.drawImage(microGridHalo, W * 0.5 - 360, 1210 - 360);
  ctx.restore();

  // PATHWAY 01 — Pure Obsidian Ink ("Through the air")
  const p1A = easeOutCubic(norm(lt, 0.08, 0.44));
  const waveP = easeOutQuart(norm(lt, 0.18, 1.15));

  const sp1 = springSettle(norm(lt, 0.08, 0.48));
  if (sp1 > 0.01) {
    ctx.save();
    ctx.translate(154, 412);
    ctx.scale(sp1, sp1);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.20)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 5;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = COL.ink;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    drawTight(ctx, '01', 0, 2, { font: '800 32px InterExtraBold', color: COL.white });
    ctx.restore();
  }

  drawMaskedText(ctx, 'Through the air', 226, 412, norm(lt, 0.12, 0.48), {
    font: '800 66px InterExtraBold',
    tracking: -2.4,
    align: 'left',
    color: COL.ink,
    shadow: 'sunlit',
    bandH: 92,
  });

  // Clean Slate->Cobalt Acoustic Wave into Sculpted Ear
  const wy1 = 620;
  ctx.save();
  ctx.globalAlpha = p1A;
  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 12;
  ctx.strokeStyle = COL.slate;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  const waveEndX = lerp(210, 790, waveP);
  ctx.beginPath();
  for (let x = 210; x <= waveEndX; x += 6) {
    const u = (x - 210) / 580;
    const env = Math.sin(u * Math.PI);
    const y = wy1 + Math.sin(x * 0.048 - lt * 8.5) * 62 * env;
    if (x === 210) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = p1A;
  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 5;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = COL.ink;
  ctx.beginPath();
  ctx.arc(154, wy1, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawTight(ctx, 'Voice', 154, wy1, { font: '700 20px InterBold', color: COL.white, alpha: p1A });

  const ex = 888;
  ctx.save();
  ctx.globalAlpha = p1A;
  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(ex, wy1, 62, -Math.PI * 0.65, Math.PI * 0.72);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(ex - 6, wy1 + 6, 32, -Math.PI * 0.45, Math.PI * 0.55);
  ctx.stroke();
  ctx.restore();

  drawTight(ctx, 'External air wave', ex, wy1 + 102, {
    font: 'italic 600 28px SerifItalic',
    align: 'right',
    color: COL.inkSoft,
    alpha: p1A,
  });

  // Crisp hairline separator
  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 1.15, 1.65));
  ctx.fillStyle = 'rgba(17, 19, 24, 0.10)';
  ctx.fillRect(110, 868, W - 220, 2);
  ctx.restore();

  // PATHWAY 02 — Luminous Cobalt Gradient ("Skull bones")
  const p2A = easeOutCubic(norm(lt, 1.35, 1.85));
  if (p2A > 0.01) {
    const sp2 = springSettle(norm(lt, 1.35, 1.80));
    ctx.save();
    ctx.translate(154, 1020);
    ctx.scale(sp2, sp2);
    ctx.shadowColor = 'rgba(37, 99, 235, 0.28)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = makeCobaltGrad(ctx, -44, -44, 44, 44);
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    drawTight(ctx, '02', 0, 2, { font: '800 32px InterExtraBold', color: COL.white });
    ctx.restore();

    drawMaskedText(ctx, 'Skull bones', 226, 1020, norm(lt, 1.40, 1.82), {
      font: '800 66px InterExtraBold',
      tracking: -2.4,
      align: 'left',
      color: COL.ink,
      shadow: 'sunlit',
      bandH: 92,
    });

    // Clean concentric harmonic Cobalt rings (smooth continuous pulse, zero harsh shockwave)
    const scx = W * 0.5;
    const scy = 1272;
    for (let k = 0; k < 3; k++) {
      const u = ((lt * 0.65) + k * 0.33) % 1;
      const rad = 112 + u * 168;
      ctx.strokeStyle = `rgba(37, 99, 235, ${(1 - u) * 0.28 * p2A})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(scx, scy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Minimalist Sculpted Sunlit Cobalt Cranium Ring + Inner Pulse Core
    ctx.save();
    ctx.globalAlpha = p2A;
    ctx.translate(scx, scy);
    ctx.shadowColor = 'rgba(37, 99, 235, 0.28)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetX = 8;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = makeCobaltGrad(ctx, -106, -138, 106, 116);
    ctx.beginPath();
    ctx.arc(0, -34, 104, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(66, 80);
    ctx.quadraticCurveTo(0, 114, -66, 80);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.arc(-16, -12, 17 + Math.sin(lt * 14) * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawRibbonText(ctx, 'vibrating like a speaker', W * 0.5, 1480, 44, norm(lt, 2.55, 3.05), {
      padX: 28,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
    });
  }
}

// A-ROLL 3 (17.00..21.15s): "Your brain hates that mismatch because it sounds like a stranger."
function renderAroll3(ctx, t, presenterCanvas) {
  const z = lerp(1.13, 1.24, easeInOutCubic(norm(t, 17.00, 21.15)));
  drawPresenterFrame(ctx, presenterCanvas, z, 0.36);

  if (t < 18.85) {
    const out = 1 - easeOutCubic(norm(t, 18.60, 18.85));
    drawMaskedText(ctx, 'Your brain hates', W * 0.5, AROLL_Y - 66, norm(t, 17.05, 17.38), {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.white,
      shadow: 'aroll',
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'that mismatch', W * 0.5, AROLL_Y + 14, 72, norm(t, 17.75, 18.18), {
      padX: 28,
      padY: 12,
      onLight: false,
      tone: 'ink',
      alpha: out,
    });
  } else {
    drawMaskedText(ctx, 'because it sounds like', W * 0.5, AROLL_Y - 84, norm(t, 18.88, 19.24), {
      font: 'italic 700 46px SerifBoldItalic',
      color: COL.white,
      shadow: 'aroll',
      bandH: 72,
    });
    drawExtrudedHeroText(ctx, 'a stranger', W * 0.5, AROLL_Y + 14, 114, norm(t, 19.45, 19.90), {
      onLight: false,
      depth: 7,
      glintPhase: norm(t, 19.85, 20.85),
    });
  }
}

// CUTAWAY 3 (21.15..26.42s): Everyone Else Knows the Recorded Version -> Completely Normal
function renderCutaway3(ctx, sunlitBg, t) {
  const lt = t - 21.15;
  ctx.drawImage(sunlitBg, 0, 0);

  const cx = W * 0.5;
  const cy = 910;
  const checkP = norm(lt, 4.05, 4.82);

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, cx - 360, cy - 360);
  ctx.restore();

  drawMaskedText(ctx, 'Good news', cx, 336, norm(lt, 0.04, 0.36), {
    font: 'italic 700 48px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 72,
  });
  drawMaskedText(ctx, 'Everyone else knows', cx, 412, norm(lt, 0.55, 1.00), {
    font: '800 66px InterExtraBold',
    tracking: -2.4,
    color: COL.ink,
    shadow: 'sunlit',
    bandH: 92,
  });
  drawRibbonText(ctx, 'the recorded version', cx, 502, 54, norm(lt, 1.38, 1.88), {
    padX: 30,
    padY: 12,
    onLight: true,
    tone: 'cobalt',
  });

  for (const rad of [184, 316]) {
    ctx.strokeStyle = 'rgba(17, 19, 24, 0.09)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  const listeners = [
    { at: 0.85, x: 254, y: 700 },
    { at: 1.20, x: 826, y: 700 },
    { at: 1.55, x: 254, y: 1120 },
    { at: 1.90, x: 826, y: 1120 },
  ];

  for (const ln of listeners) {
    const p = springSettle(norm(lt, ln.at, ln.at + 0.45));
    if (p <= 0.02) continue;

    ctx.strokeStyle = 'rgba(37, 99, 235, 0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(lerp(cx, ln.x, clamp(p)), lerp(cy, ln.y, clamp(p)));
    ctx.stroke();

    ctx.save();
    ctx.translate(ln.x, ln.y);
    ctx.scale(p, p);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = COL.white;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.fillStyle = COL.ink;
    ctx.beginPath();
    ctx.arc(0, -14, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 32, 30, Math.PI, 0);
    ctx.fill();

    drawFloatingCheck(ctx, 48, -46, 19, clamp((lt - ln.at - 0.22) * 2.2));
    ctx.restore();
  }

  const hubP = springSettle(norm(lt, 0.10, 0.50));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(hubP, hubP);
  ctx.shadowColor = 'rgba(37, 99, 235, 0.28)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = makeCobaltGrad(ctx, -92, -92, 92, 92);
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  drawTight(ctx, 'Recorded', 0, -12, { font: '800 25px InterExtraBold', color: COL.white });
  drawTight(ctx, 'Voice', 0, 18, { font: 'italic 600 24px SerifItalic', color: 'rgba(255,255,255,0.9)' });
  ctx.restore();

  const vA = easeOutCubic(norm(lt, 3.40, 3.90));
  if (vA > 0.01) {
    drawFloatingCheck(ctx, cx, 1340, 44, checkP);
    drawRibbonText(ctx, 'completely normal', cx, 1456, 56, norm(lt, 3.85, 4.35), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
      alpha: vA,
    });
  }
}

// A-ROLL 4 (26.42..29.65s): "Your skull naturally boosts deep, warm bass tones,"
function renderAroll4(ctx, t, presenterCanvas) {
  const z = lerp(1.13, 1.21, norm(t, 26.42, 29.65));
  drawPresenterFrame(ctx, presenterCanvas, z, 0.36);

  if (t < 27.95) {
    const out = 1 - easeOutCubic(norm(t, 27.68, 27.95));
    drawMaskedText(ctx, 'Your skull', W * 0.5, AROLL_Y - 62, norm(t, 26.46, 26.78), {
      font: '600 44px InterSemiBold',
      tracking: -1.0,
      color: COL.white,
      shadow: 'aroll',
      alpha: out,
      bandH: 72,
    });
    drawMaskedText(ctx, 'naturally boosts', W * 0.5, AROLL_Y + 18, norm(t, 26.95, 27.32), {
      font: 'italic 700 58px SerifBoldItalic',
      color: COL.white,
      shadow: 'aroll',
      alpha: out,
      bandH: 88,
    });
  } else {
    const db = Math.round(lerp(4, 12, easeOutCubic(norm(t, 27.98, 29.10))));
    drawExtrudedHeroText(ctx, `+${db} dB`, W * 0.5, AROLL_Y - 56, 118, norm(t, 27.95, 28.35), {
      onLight: false,
      depth: 7,
      glintPhase: norm(t, 28.40, 29.35),
    });
    drawRibbonText(ctx, 'deep, warm bass tones', W * 0.5, AROLL_Y + 46, 52, norm(t, 28.18, 28.65), {
      padX: 28,
      padY: 12,
      onLight: false,
      tone: 'cobalt',
    });
  }
}

// CUTAWAY 4 (29.65..36.12s): Open Sunlit Parametric Bass EQ (Obsidian -> Cobalt High-Pass Sweep)
function renderCutaway4(ctx, sunlitBg, t) {
  const lt = t - 29.65;
  ctx.drawImage(sunlitBg, 0, 0);

  const swellP = easeOutQuart(norm(lt, 0.15, 1.55));
  const sliceP = easeInOutCubic(norm(lt, 3.85, 5.45));
  const isSliced = sliceP > 0.16;

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.05, 0.55));
  ctx.drawImage(microGridHalo, W * 0.5 - 360, 860 - 360);
  ctx.restore();

  if (!isSliced) {
    drawMaskedText(ctx, 'Inside your head', W * 0.5, 360, norm(lt, 0.06, 0.42), {
      font: 'italic 700 46px SerifBoldItalic',
      color: COL.inkSoft,
      bandH: 72,
    });
    drawRibbonText(ctx, 'Way richer bass', W * 0.5, 452, 68, norm(lt, 0.18, 0.64), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'ink',
    });
  } else {
    drawMaskedText(ctx, 'Microphone captures air', W * 0.5, 360, norm(lt, 4.02, 4.42), {
      font: 'italic 700 44px SerifBoldItalic',
      color: COL.inkSoft,
      bandH: 72,
    });
    drawRibbonText(ctx, 'Bass stripped away', W * 0.5, 452, 66, norm(lt, 4.15, 4.65), {
      padX: 30,
      padY: 12,
      onLight: true,
      tone: 'cobalt',
    });
  }

  const gx = 96;
  const gw = W - 192;
  const zeroY = 1040;
  const maxBoostPx = 340;

  ctx.save();
  for (const [label, dy] of [['+12 dB', -maxBoostPx], ['+6 dB', -maxBoostPx * 0.5], ['0 dB', 0]]) {
    const ly = zeroY + dy;
    ctx.strokeStyle = dy === 0 ? 'rgba(17, 19, 24, 0.18)' : 'rgba(17, 19, 24, 0.08)';
    ctx.lineWidth = dy === 0 ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(gx, ly);
    ctx.lineTo(gx + gw, ly);
    ctx.stroke();

    drawTight(ctx, label, gx, ly - 18, {
      font: '600 20px InterSemiBold',
      align: 'left',
      color: COL.inkMute,
    });
  }

  const freqs = ['60 Hz', '120 Hz', '250 Hz', '1 kHz', '4 kHz'];
  freqs.forEach((f, idx) => {
    const fx = gx + (idx / (freqs.length - 1)) * gw;
    drawTight(ctx, f, fx, zeroY + 46, {
      font: '700 22px InterBold',
      align: idx === 0 ? 'left' : idx === freqs.length - 1 ? 'right' : 'center',
      color: idx <= 1 ? (isSliced ? COL.cobalt : COL.ink) : COL.inkMute,
    });
  });
  ctx.restore();

  const bassAmp = (u) => Math.exp(-Math.pow((u - 0.19) / 0.16, 2)) * maxBoostPx * swellP;

  if (sliceP > 0.04) {
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(17, 19, 24, 0.28)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const px = gx + u * gw;
      const py = zeroY - bassAmp(u) - Math.sin(u * 14) * 8;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  const cutoffU = lerp(-0.08, 0.44, sliceP);
  const pts = [];
  for (let i = 0; i <= 90; i++) {
    const u = i / 90;
    const px = gx + u * gw;
    const filterFactor = sliceP <= 0.01 ? 1.0 : clamp((u - cutoffU) / 0.12);
    const liveH = bassAmp(u) * easeInOutCubic(filterFactor) + 22 * (0.4 + 0.6 * Math.abs(Math.sin(u * 11 + lt * 3.8)));
    pts.push([px, zeroY - liveH]);
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(gx, zeroY);
  for (const [px, py] of pts) ctx.lineTo(px, py);
  ctx.lineTo(gx + gw, zeroY);
  ctx.closePath();
  const fillG = ctx.createLinearGradient(0, zeroY - maxBoostPx, 0, zeroY);
  if (isSliced) {
    fillG.addColorStop(0, 'rgba(37, 99, 235, 0.22)');
    fillG.addColorStop(1, 'rgba(37, 99, 235, 0.02)');
  } else {
    fillG.addColorStop(0, 'rgba(17, 19, 24, 0.18)');
    fillG.addColorStop(1, 'rgba(17, 19, 24, 0.02)');
  }
  ctx.fillStyle = fillG;
  ctx.fill();

  ctx.shadowColor = isSliced ? 'rgba(37, 99, 235, 0.24)' : 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 12;
  ctx.strokeStyle = isSliced ? makeCobaltGrad(ctx, gx, zeroY - 100, gx + gw, zeroY) : COL.ink;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.stroke();
  ctx.restore();

  const dbAlpha = 1 - clamp(sliceP * 14);
  if (dbAlpha > 0.01) {
    drawExtrudedHeroText(ctx, '+12 dB', gx + gw * 0.22, zeroY - maxBoostPx - 36, 62, norm(lt, 0.45, 0.95), {
      onLight: true,
      depth: 5,
      glintPhase: norm(lt, 1.35, 2.35),
      alpha: dbAlpha,
    });
  }

  if (sliceP > 0.02 && sliceP < 0.98) {
    const fx = gx + clamp(cutoffU, 0, 1) * gw;
    ctx.save();
    ctx.strokeStyle = makeCobaltGrad(ctx, fx, zeroY - maxBoostPx - 36, fx, zeroY + 12);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx, zeroY - maxBoostPx - 36);
    ctx.lineTo(fx, zeroY + 12);
    ctx.stroke();
    ctx.restore();

    drawRibbonText(ctx, 'High-pass cut', fx, zeroY - maxBoostPx - 70, 24, clamp((sliceP - 0.04) * 5), {
      padX: 16,
      padY: 8,
      onLight: true,
      tone: 'cobalt',
    });
  }

  drawTight(
    ctx,
    isSliced ? 'Only bright air frequencies remain' : 'Bones amplify 60–250 Hz low tones',
    W * 0.5,
    1264,
    {
      font: 'italic 700 40px SerifBoldItalic',
      color: COL.inkSoft,
      alpha: easeOutCubic(norm(lt, 0.45, 0.90)),
    }
  );
}

// A-ROLL 5 (36.12..41.35s): "Want to test it right now? Hold two flat hands in front of your ears, and talk."
function renderAroll5(ctx, t, presenterCanvas) {
  const z = lerp(1.10, 1.14, norm(t, 36.12, 41.35));
  drawPresenterFrame(ctx, presenterCanvas, z, 0.36);

  if (t >= 38.20 && t < 41.32) {
    const hp = easeOutQuart(norm(t, 38.20, 38.68));
    const out = 1 - norm(t, 41.00, 41.32);
    ctx.save();
    ctx.globalAlpha = hp * out * 0.88;
    ctx.fillStyle = makeCobaltGrad(ctx, 0, 460, 0, 800);
    ctx.beginPath();
    ctx.roundRect(48, 460, 12, 340, 6);
    ctx.roundRect(W - 60, 460, 12, 340, 6);
    ctx.fill();
    ctx.restore();
  }

  if (t < 38.05) {
    const out = 1 - easeOutCubic(norm(t, 37.78, 38.05));
    drawMaskedText(ctx, 'Want to test it', W * 0.5, AROLL_Y - 62, norm(t, 36.22, 36.54), {
      font: '600 42px InterSemiBold',
      tracking: -1.0,
      color: COL.white,
      shadow: 'aroll',
      alpha: out,
      bandH: 72,
    });
    drawRibbonText(ctx, 'right now?', W * 0.5, AROLL_Y + 22, 74, norm(t, 36.85, 37.25), {
      padX: 28,
      padY: 12,
      onLight: false,
      tone: 'cobalt',
      alpha: out,
    });
  } else {
    drawRibbonText(ctx, 'Hold two flat hands', W * 0.5, AROLL_Y - 34, 62, norm(t, 38.10, 38.55), {
      padX: 28,
      padY: 12,
      onLight: false,
      tone: 'cobalt',
    });
    drawMaskedText(ctx, 'in front of your ears, and talk', W * 0.5, AROLL_Y + 66, norm(t, 39.25, 39.65), {
      font: 'italic 700 44px SerifBoldItalic',
      color: COL.white,
      shadow: 'aroll',
      bandH: 70,
    });
  }
}

// CUTAWAY 5 (41.35..43.00s): Minimalist Two-Hand Shield Isolation
function renderCutaway5(ctx, sunlitBg, t) {
  const lt = t - 41.35;
  ctx.drawImage(sunlitBg, 0, 0);

  const cx = W * 0.5;
  const cy = 940;
  const shieldP = springSettle(norm(lt, 0.06, 0.56));

  ctx.save();
  ctx.globalAlpha = easeOutCubic(norm(lt, 0.04, 0.36));
  ctx.drawImage(microGridHalo, cx - 360, cy - 360);
  ctx.restore();

  drawMaskedText(ctx, 'Air sound isolated', cx, 420, norm(lt, 0.0, 0.36), {
    font: '800 72px InterExtraBold',
    tracking: -2.6,
    color: COL.ink,
    shadow: 'sunlit',
    bandH: 96,
  });
  drawMaskedText(ctx, 'Hands block deep resonance reflection', cx, 496, norm(lt, 0.12, 0.46), {
    font: 'italic 700 36px SerifBoldItalic',
    color: COL.inkSoft,
    bandH: 58,
  });

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = COL.white;
  ctx.beginPath();
  ctx.arc(cx, cy, 134, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = COL.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 134, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = COL.ink;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy - 132);
  ctx.lineTo(cx, cy - 166);
  ctx.lineTo(cx + 20, cy - 132);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = makeCobaltGrad(ctx, cx - 156, cy - 34, cx + 156, cy + 34);
  ctx.beginPath();
  ctx.roundRect(cx - 156, cy - 34, 24, 68, 12);
  ctx.roundRect(cx + 132, cy - 34, 24, 68, 12);
  ctx.fill();

  const hxOff = lerp(320, 218, shieldP);
  ctx.save();
  ctx.shadowColor = 'rgba(37, 99, 235, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = makeCobaltGrad(ctx, 0, cy - 132, 0, cy + 78);
  ctx.beginPath();
  ctx.roundRect(cx - hxOff - 18, cy - 132, 34, 210, 17);
  ctx.roundRect(cx + hxOff - 16, cy - 132, 34, 210, 17);
  ctx.fill();
  ctx.restore();

  for (let i = 0; i < 3; i++) {
    const u = ((lt * 1.4) + i * 0.33) % 1;
    ctx.strokeStyle = `rgba(37, 99, 235, ${(1 - u) * 0.65})`;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy - 170, 36 + u * 110, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  }

  drawRibbonText(ctx, 'Thinner mic voice heard live', cx, cy + 286, 40, norm(lt, 0.28, 0.72), {
    padX: 28,
    padY: 12,
    onLight: true,
    tone: 'cobalt',
  });
}

// A-ROLL 6 FINALE (43.00..44.75s): "You will hear that thinner voice"
function renderAroll6(ctx, t, presenterCanvas) {
  const z = lerp(1.16, 1.24, norm(t, 43.00, 44.75));
  drawPresenterFrame(ctx, presenterCanvas, z, 0.36);

  drawMaskedText(ctx, 'You will hear', W * 0.5, AROLL_Y - 62, norm(t, 43.02, 43.34), {
    font: 'italic 700 54px SerifBoldItalic',
    color: COL.white,
    shadow: 'aroll',
    bandH: 82,
  });
  drawRibbonText(ctx, 'that thinner voice', W * 0.5, AROLL_Y + 26, 68, norm(t, 43.68, 44.12), {
    padX: 30,
    padY: 12,
    onLight: false,
    tone: 'cobalt',
  });
  drawTight(ctx, 'made by mia', W * 0.5, AROLL_Y + 124, {
    font: '600 24px InterSemiBold',
    tracking: 2.2,
    color: 'rgba(255,255,255,0.72)',
    alpha: easeOutCubic(norm(t, 44.05, 44.45)),
  });
}

// ============================================================================
// PROMPT-MOTION TRANSITIONS: BRIGHT SWEEP, CLEAN SLIDE, AND CIRCLE IRIS
// ============================================================================
function txBrightSweep(ctx, a, b, rawP) {
  const p = easeInOutQuart(clamp(rawP));
  if (p < 0.5) ctx.drawImage(a, 0, 0);
  else ctx.drawImage(b, 0, 0);
  const flash = Math.sin(p * Math.PI);
  ctx.fillStyle = `rgba(248, 250, 252, ${Math.pow(flash, 0.85) * 0.96})`;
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

// Prompt-Motion signature: circle opens out of the center to reveal next scene cleanly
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

// ============================================================================
// RENDER SCENE BY TIME
// ============================================================================
function renderSceneAt(ctx, sunlitBg, presenterCanvas, t) {
  if (t < 3.40) renderAroll1(ctx, t, presenterCanvas);
  else if (t < 8.58) renderCutaway1(ctx, sunlitBg, t);
  else if (t < 11.85) renderAroll2(ctx, t, presenterCanvas);
  else if (t < 17.00) renderCutaway2(ctx, sunlitBg, t);
  else if (t < 21.15) renderAroll3(ctx, t, presenterCanvas);
  else if (t < 26.42) renderCutaway3(ctx, sunlitBg, t);
  else if (t < 29.65) renderAroll4(ctx, t, presenterCanvas);
  else if (t < 36.12) renderCutaway4(ctx, sunlitBg, t);
  else if (t < 41.35) renderAroll5(ctx, t, presenterCanvas);
  else if (t < 43.00) renderCutaway5(ctx, sunlitBg, t);
  else renderAroll6(ctx, t, presenterCanvas);
}

// ============================================================================
// STREAMING FFMPEG PIPE
// ============================================================================
async function main() {
  const sunlitBg = buildSunlitBackdrop();
  fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });
  const tStart = Date.now();

  const mainC = createCanvas(W, H);
  const ctx = mainC.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const arollC = createCanvas(W, H);
  const arollCtx = arollC.getContext('2d');
  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');

  if (BENCH_ONLY) {
    const sampleTimes = [2.4, 7.6, 15.2, 24.8, 34.4, 42.1, 44.1];
    const b0 = Date.now();
    for (let rep = 0; rep < 3; rep++) {
      for (const st of sampleTimes) {
        renderSceneAt(ctx, sunlitBg, arollC, st);
        ctx.getImageData(0, 0, W, H);
      }
    }
    const elapsed = (Date.now() - b0) / 1000;
    const nFrames = sampleTimes.length * 3;
    console.log(`BENCH: ${nFrames} frames in ${elapsed.toFixed(2)}s -> ${(nFrames / elapsed).toFixed(2)} fps`);
    return;
  }

  const decoder = spawn(
    'ffmpeg',
    [
      '-v', 'error',
      '-i', RAW_VIDEO,
      '-vf', 'scale=1080:1920:flags=lanczos,unsharp=3:3:0.25:3:3:0.0,eq=contrast=1.03:saturation=1.02:brightness=0.004',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-vsync', 'passthrough',
      'pipe:1',
    ],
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
    { at: 3.40, style: 'bright' },
    { at: 8.58, style: 'bright' },
    { at: 11.85, style: 'iris', cy: AROLL_Y },
    { at: 17.00, style: 'bright' },
    { at: 21.15, style: 'slideX' },
    { at: 26.42, style: 'bright' },
    { at: 29.65, style: 'slideX' },
    { at: 36.12, style: 'bright' },
    { at: 41.35, style: 'slideY' },
    { at: 43.00, style: 'iris', cy: 940 },
  ];
  const TR = 0.26;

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
      const bnd = boundaries.find((b) => Math.abs(t - b.at) < TR / 2);

      if (bnd) {
        const p = norm(t, bnd.at - TR / 2, bnd.at + TR / 2);
        renderSceneAt(ctxA, sunlitBg, arollC, Math.min(bnd.at - 0.01, t));
        renderSceneAt(ctxB, sunlitBg, arollC, Math.max(bnd.at + 0.01, t));
        if (bnd.style === 'slideX') txCleanSlide(ctx, bufA, bufB, p, 'x');
        else if (bnd.style === 'slideY') txCleanSlide(ctx, bufA, bufB, p, 'y');
        else if (bnd.style === 'iris') txCircleIris(ctx, bufA, bufB, p, bnd.cy);
        else txBrightSweep(ctx, bufA, bufB, p);
      } else {
        renderSceneAt(ctx, sunlitBg, arollC, t);
      }

      if (t > 44.50) {
        ctx.fillStyle = `rgba(0, 0, 0, ${norm(t, 44.50, 44.75) * 0.30})`;
        ctx.fillRect(0, 0, W, H);
      }

      const outRaw = ctx.getImageData(0, 0, W, H).data;
      if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
        await waitDrain();
      }

      frameIdx++;
      if (frameIdx % 120 === 0 || frameIdx === TOTAL_FRAMES) {
        const pct = ((frameIdx / TOTAL_FRAMES) * 100).toFixed(0);
        const el = ((Date.now() - tStart) / 1000).toFixed(1);
        process.stdout.write(`\rRendered ${frameIdx}/${TOTAL_FRAMES} (${pct}%) in ${el}s [${(frameIdx / Math.max(0.1, Number(el))).toFixed(2)} fps]`);
      }
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg encoder exit ${code}`))));
    encoder.on('error', reject);
  });

  const stat = fs.statSync(OUT_MP4);
  console.log(`\nDONE Voice Prompt-Motion v3 -> ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${frameIdx} frames, ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
