#!/usr/bin/env node
/**
 * WHY "I'M NOT A ROBOT" WATCHES YOUR MOUSE — Clean Monochrome Kinetic Motion (1080×1920 @ 60fps)
 * 3,900 frames (65.000s exact, synced word-for-word to Sarah ElevenLabs voiceover)
 *
 * Design Language:
 *   - Pure #FFFFFF studio white background with whisper-subtle architectural dot grid
 *   - 100% Monochrome palette (#000000 black, #52525B charcoal grey, #111114 dark UI cards, #FFFFFF white)
 *   - ZERO bright colors, ZERO caption underlines, ZERO colored SaaS boxes / pills
 *   - Word-by-word kinetic Inter typography synced directly to exact speech onset timestamps
 *   - Soft realistic studio elevation shadows on floating UI mockups & icons
 *   - 60 FPS native 1:1 canvas (zero vibration, zero onset shake, continuous 240-pt cursor curves)
 */
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const W = 1080;
const H = 1920;
const FPS = 60;
const TOTAL_FRAMES = 3900; // 65.000s exact
const QC_MODE = process.argv.includes('--qc');
const BENCH_ONLY = process.argv.includes('--bench');

const AUDIO_WAV = 'tmp_robot/audio_final.wav';
const STREET_IMG_PATH = 'src/assets/images/captcha_street_crosswalk_1797161248150.jpg';
const OUT_MP4 = 'public/assets/made_by_mia_robot_final.mp4';

// ============================================================================
// PURE MONOCHROME STUDIO PALETTE
// ============================================================================
const PAL = {
  bg: '#FFFFFF',
  gridDot: 'rgba(0, 0, 0, 0.11)',
  black: '#000000',
  ink: '#111114',
  darkSurface: '#18181B',
  darkMuted: '#27272A',
  grey: '#52525B',
  greyLight: '#71717A',
  ghostLine: '#D4D4D8',
  hairline: '#E4E4E7',
  surfaceSoft: '#F4F4F5',
  white: '#FFFFFF',
  captchaBlue: '#1A73E8',
  captchaBlueLight: '#D2E3FC',
};

// ============================================================================
// FONTS — PURE INTER FAMILY ONLY
// ============================================================================
const FONT_FILES = [
  ['node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2', 'Inter400'],
  ['node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2', 'Inter500'],
  ['node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2', 'Inter600'],
  ['node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2', 'Inter700'],
  ['node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2', 'Inter800'],
  ['node_modules/@fontsource/inter/files/inter-latin-900-normal.woff2', 'Inter900'],
];
for (const [fp, alias] of FONT_FILES) {
  if (!fs.existsSync(fp)) throw new Error(`Missing font: ${fp}`);
  GlobalFonts.registerFromPath(fp, alias);
}

// ============================================================================
// MATH, CUBIC-BEZIER SPEED GRAPH & CONTINUOUS CURVE SAMPLING
// ============================================================================
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (t, t0, t1) => clamp((t - t0) / Math.max(1e-6, t1 - t0));

function cubicBezier(x1, y1, x2, y2) {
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

const AE = {
  expoOut: cubicBezier(0.16, 1.0, 0.3, 1.0),
  quartOut: cubicBezier(0.22, 1.0, 0.36, 1.0),
  whip: cubicBezier(0.78, 0.0, 0.22, 1.0),
  settle: (x) => {
    const t = clamp(x);
    if (t === 0 || t === 1) return t;
    return 1 - Math.exp(-8.5 * t) * Math.cos(7.0 * t);
  },
};

function buildPath(steps, fn) {
  const pts = new Array(steps + 1);
  for (let i = 0; i <= steps; i++) pts[i] = fn(i / steps);
  return pts;
}

function samplePathPoint(pts, u) {
  const f = clamp(u) * (pts.length - 1);
  const i0 = Math.floor(f);
  const i1 = Math.min(pts.length - 1, i0 + 1);
  const frac = f - i0;
  return [lerp(pts[i0][0], pts[i1][0], frac), lerp(pts[i0][1], pts[i1][1], frac)];
}

function strokePathProgress(ctx, pts, u, color, width, dash = []) {
  const f = clamp(u) * (pts.length - 1);
  if (f <= 0.05) return;
  const i0 = Math.floor(f);
  const [ex, ey] = samplePathPoint(pts, u);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dash.length) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= i0; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// TYPOGRAPHY PRIMITIVES — WORD-BY-WORD KINETIC INTER BLACK CAPTIONS
// ============================================================================
function measureTight(ctx, text, tracking = -1.6) {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += ctx.measureText(text[i]).width;
    if (i < text.length - 1) w += tracking;
  }
  return w;
}

function drawText(ctx, text, x, y, opts = {}) {
  const {
    font = '800 72px Inter800',
    tracking = -1.5,
    align = 'left',
    color = PAL.black,
    alpha = 1,
    scale = 1,
    dx = 0,
    dy = 0,
  } = opts;
  if (alpha <= 0.005 || !text) return 0;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.translate(x + dx, y + dy);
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

/**
 * Word-by-word kinetic caption renderer (InsiderForce smooth kinetic rhythm):
 *   - Pure Inter font family ONLY, pure #000000 black text, ZERO underlines, ZERO colors
 *   - Each word glides upward (dy: +26 -> 0), settles smoothly in scale (0.93 -> 1.0),
 *     and shifts smoothly from light-entrance opacity to crisp full #000000 black
 *   - Supports clean multi-line centered or left-aligned composition
 */
function drawKineticLines(ctx, lines, x, yStart, t, opts = {}) {
  const {
    size = 72,
    lineHeight = size * 1.18,
    align = 'center',
    alpha = 1,
    tOut = null,
  } = opts;
  if (alpha <= 0.005) return;

  let globalFade = alpha;
  let globalExitDy = 0;
  if (tOut !== null && t >= tOut) {
    const op = AE.whip(norm(t, tOut, tOut + 0.24));
    globalFade *= 1 - op;
    globalExitDy = -op * 26;
  }
  if (globalFade <= 0.005) return;

  for (let li = 0; li < lines.length; li++) {
    const words = lines[li];
    const lineY = yStart + li * lineHeight + globalExitDy;

    // Measure every word in the line
    const measured = words.map((w) => {
      const weight = w.bold ? 800 : 500;
      const wSize = w.size || (w.bold ? size : Math.round(size * 0.94));
      const font = `${weight} ${wSize}px Inter${weight}`;
      const tracking = -wSize * 0.032;
      ctx.save();
      ctx.font = font;
      const width = measureTight(ctx, w.text, tracking);
      const spaceW = ctx.measureText(' ').width * 0.85;
      ctx.restore();
      const enter = AE.expoOut(norm(t, w.t, w.t + 0.24));
      return { ...w, font, tracking, width, spaceW, enter };
    });

    // Center smoothly across currently-active words so early words never hang far left
    let visibleW = 0;
    let seenAny = false;
    for (let wi = 0; wi < measured.length; wi++) {
      const m = measured[wi];
      if (m.enter <= 0.005) continue;
      const wGrow = clamp(m.enter * 1.45);
      if (seenAny) visibleW += m.spaceW * wGrow;
      visibleW += m.width * wGrow;
      seenAny = true;
    }
    if (!seenAny) continue;

    let cursorX = align === 'center' ? x - visibleW * 0.5 : align === 'right' ? x - visibleW : x;

    let drewPrev = false;
    for (let wi = 0; wi < measured.length; wi++) {
      const m = measured[wi];
      if (m.enter <= 0.005) continue;
      const wGrow = clamp(m.enter * 1.45);
      if (drewPrev) cursorX += m.spaceW * wGrow;
      const effW = m.width * wGrow;
      const dy = (1 - m.enter) * 24;
      const sc = lerp(0.93, 1.0, m.enter);
      const wAlpha = globalFade * clamp(m.enter * 1.35);
      drawText(ctx, m.text, cursorX + effW * 0.5, lineY + dy, {
        font: m.font,
        tracking: m.tracking,
        align: 'center',
        color: PAL.black,
        alpha: wAlpha,
        scale: sc,
      });
      cursorX += effW;
      drewPrev = true;
    }
  }
}

// Soft monochrome floating surface with realistic studio elevation shadow
function drawElevatedPanel(ctx, x, y, w, h, fill = PAL.white, radius = 26, alpha = 1, shadowAmt = 1, stroke = null) {
  if (alpha <= 0.005 || w <= 2 || h <= 2) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  if (shadowAmt > 0) {
    ctx.shadowColor = `rgba(0, 0, 0, ${0.11 * shadowAmt})`;
    ctx.shadowBlur = 36 * shadowAmt;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 16 * shadowAmt;
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  if (stroke) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCheckDot(ctx, cx, cy, r, prog, fillCol = PAL.ink, tickCol = PAL.white, ringCol = PAL.hairline) {
  const p = clamp(prog);
  ctx.save();
  if (p < 0.05) {
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 3;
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
      ctx.lineWidth = Math.max(3, r * 0.22);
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

function drawCursorArrow(ctx, x, y, scale = 1, fill = PAL.black, stroke = PAL.white) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.20)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 44);
  ctx.lineTo(11, 33);
  ctx.lineTo(20, 50);
  ctx.lineTo(27, 46);
  ctx.lineTo(18, 29);
  ctx.lineTo(32, 29);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

// Monochrome floating tag (black capsule, white text)
function drawMonoTag(ctx, text, x, y, alpha = 1) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.font = '600 20px Inter600';
  const tw = measureTight(ctx, text, 0);
  const bw = tw + 30;
  const bh = 38;
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.roundRect(x - bw * 0.5, y - bh * 0.5, bw, bh, 19);
  ctx.fill();
  drawText(ctx, text, x, y + 1, {
    font: '600 20px Inter600',
    tracking: 0,
    align: 'center',
    color: PAL.white,
  });
  ctx.restore();
}

function drawTopProgress(ctx, t) {
  ctx.save();
  ctx.fillStyle = PAL.hairline;
  ctx.fillRect(80, 92, 920, 3);
  ctx.fillStyle = PAL.black;
  ctx.fillRect(80, 92, 920 * clamp(t / 65.0), 3);
  ctx.restore();
}

// ============================================================================
// PRE-RENDERED PURE #FFFFFF + SUBTLE ARCHITECTURAL DOT GRID + PHOTO BUFFERS
// ============================================================================
async function prepareAssets() {
  const whiteBg = createCanvas(W, H);
  const wctx = whiteBg.getContext('2d');
  wctx.fillStyle = PAL.bg;
  wctx.fillRect(0, 0, W, H);

  // Subtle architectural dot grid matching reference studio aesthetic
  wctx.fillStyle = PAL.gridDot;
  for (let gx = 48; gx < W; gx += 64) {
    for (let gy = 48; gy < H; gy += 64) {
      wctx.beginPath();
      wctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
      wctx.fill();
    }
  }

  const img = await loadImage(STREET_IMG_PATH);
  const gridSz = 900;
  const photoSharp = createCanvas(gridSz, gridSz);
  const sctx = photoSharp.getContext('2d');
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(img, 0, 0, gridSz, gridSz);

  const tiny = createCanvas(58, 58);
  const tctx = tiny.getContext('2d');
  tctx.imageSmoothingEnabled = true;
  tctx.imageSmoothingQuality = 'high';
  tctx.drawImage(photoSharp, 0, 0, 58, 58);
  const photoBlurry = createCanvas(gridSz, gridSz);
  const bctx = photoBlurry.getContext('2d');
  bctx.imageSmoothingEnabled = true;
  bctx.imageSmoothingQuality = 'high';
  bctx.drawImage(tiny, 0, 0, gridSz, gridSz);

  return { whiteBg, photoSharp, photoBlurry };
}

// ============================================================================
// HIGH-DENSITY CONTINUOUS PATHS (240 POINTS -> SILKY SMOOTH AT 60 FPS)
// ============================================================================
const ACT1_CHK_X = 184;
const ACT1_CHK_SZ = 88;
function getAct1Path(chkY) {
  const targetX = ACT1_CHK_X + ACT1_CHK_SZ * 0.5;
  const targetY = chkY + ACT1_CHK_SZ * 0.5;
  return buildPath(240, (u) => {
    const env = Math.sin(u * Math.PI);
    return [
      lerp(240, targetX, u) + env * 95 + env * Math.sin(u * 14) * 5,
      lerp(1360, targetY, u) + env * Math.sin(u * Math.PI * 1.4) * 45,
    ];
  });
}

const TARGET_CX = 805;
const TARGET_CY = 695;
const BOT_START_X = 185;
const BOT_START_Y = 1320;

const ACT2_HUMAN_PATH = buildPath(240, (u) => {
  const endX = TARGET_CX + 26;
  const endY = TARGET_CY - 18;
  const bx = Math.pow(1 - u, 2) * BOT_START_X + 2 * (1 - u) * u * 310 + u * u * endX;
  const by = Math.pow(1 - u, 2) * BOT_START_Y + 2 * (1 - u) * u * 740 + u * u * endY;
  const wobbleEnv = Math.sin(u * Math.PI);
  return [
    bx + Math.sin(u * 23) * 14 * wobbleEnv + Math.cos(u * 39) * 5 * wobbleEnv,
    by + Math.cos(u * 19) * 12 * wobbleEnv + Math.sin(u * 31) * 5 * wobbleEnv,
  ];
});

const ACT5_PATH = buildPath(240, (u) => {
  const env = Math.sin(u * Math.PI);
  return [
    lerp(185, W * 0.5, u) + env * 58 + env * Math.sin(u * 18) * 6,
    lerp(720, 520, u) - env * Math.sin(u * Math.PI * 1.2) * 34,
  ];
});

// ============================================================================
// ACT 1 (0.00 -> 8.15s) — THE CHECKBOX ILLUSION (PURE MONOCHROME)
// ============================================================================
function drawAct1(ctx, t, bg) {
  ctx.drawImage(bg.whiteBg, 0, 0);
  drawTopProgress(ctx, t);

  // Caption 1: 0.12 -> 2.48s ("When you click I'm not a robot,")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'When', t: 0.12, bold: false },
        { text: 'you', t: 0.34, bold: false },
        { text: 'click', t: 0.58, bold: true },
      ],
      [
        { text: '"I\'m', t: 0.92, bold: true },
        { text: 'not', t: 1.18, bold: true },
        { text: 'a', t: 1.40, bold: true },
        { text: 'robot"', t: 1.56, bold: true },
      ],
    ],
    W * 0.5,
    360,
    t,
    { size: 78, tOut: 2.32 }
  );

  // Caption 2: 2.48 -> 5.75s ("the website doesn't actually care that you click the box.")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'the', t: 2.48, bold: false },
        { text: 'website', t: 2.66, bold: false },
        { text: "doesn't", t: 3.05, bold: true },
      ],
      [
        { text: 'actually', t: 3.45, bold: true },
        { text: 'care', t: 3.85, bold: true },
      ],
      [
        { text: 'that', t: 4.25, bold: false },
        { text: 'you', t: 4.44, bold: false },
        { text: 'click', t: 4.65, bold: false },
        { text: 'the', t: 4.92, bold: false },
        { text: 'box.', t: 5.10, bold: true },
      ],
    ],
    W * 0.5,
    315,
    t,
    { size: 70, tOut: 5.65 }
  );

  // Caption 3: 5.85 -> 8.15s ("It's watching how you got there.") — ZERO boxes, ZERO colors!
  drawKineticLines(
    ctx,
    [
      [
        { text: "It's", t: 5.85, bold: false },
        { text: 'watching', t: 6.12, bold: true },
      ],
      [
        { text: 'how', t: 6.60, bold: true },
        { text: 'you', t: 6.85, bold: true },
        { text: 'got', t: 7.05, bold: true },
        { text: 'there.', t: 7.28, bold: true },
      ],
    ],
    W * 0.5,
    350,
    t,
    { size: 80 }
  );

  // Hero reCAPTCHA Widget (pure white + soft studio shadow, monochrome check)
  const shiftUp = AE.whip(norm(t, 5.75, 6.45));
  const showTrack = AE.expoOut(norm(t, 5.85, 6.65));
  const boxY = lerp(740, 680, shiftUp);
  const boxIn = AE.expoOut(norm(t, 0.15, 0.85));
  const boxFade = lerp(1, 0.42, AE.expoOut(norm(t, 3.2, 4.5)));
  const bx = 130;
  const bw = 820;
  const bh = 210;

  drawElevatedPanel(ctx, bx, boxY, bw, bh, PAL.white, 26, boxIn, 1.0, PAL.hairline);

  const chkX = bx + 54;
  const chkY = boxY + 61;
  const chkSz = 88;
  const clickT = norm(t, 1.48, 2.05);

  ctx.save();
  ctx.globalAlpha = boxIn * boxFade;
  drawElevatedPanel(ctx, chkX, chkY, chkSz, chkSz, clickT > 0.15 ? PAL.surfaceSoft : PAL.white, 16, 1, 0, PAL.hairline);
  if (clickT > 0.15) {
    drawCheckDot(ctx, chkX + chkSz * 0.5, chkY + chkSz * 0.5, 30, norm(t, 1.52, 2.1), PAL.ink, PAL.white);
  }
  drawText(ctx, "I'm not a robot", chkX + 124, boxY + bh * 0.5, {
    font: '600 40px Inter600',
    tracking: -0.8,
    color: PAL.ink,
  });

  // Monochrome refresh arc
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(bx + bw - 88, boxY + 92, 22, -Math.PI * 0.8, Math.PI * 0.5);
  ctx.stroke();
  drawText(ctx, 'reCAPTCHA', bx + bw - 88, boxY + 148, {
    font: '500 15px Inter500',
    tracking: 0.4,
    color: PAL.greyLight,
    align: 'center',
  });
  ctx.restore();

  // Cursor trajectory — crisp monochrome black/grey dashed -> solid black bold path (stops cleanly under cursor tip!)
  const pathPts = getAct1Path(chkY);
  const curMove = AE.quartOut(norm(t, 0.35, 1.50));
  const strokeEnd = curMove > 0.03 ? Math.max(0, curMove - 0.015) : curMove;
  strokePathProgress(
    ctx,
    pathPts,
    strokeEnd,
    showTrack > 0.2 ? PAL.black : 'rgba(0, 0, 0, 0.24)',
    lerp(4.5, 9, showTrack),
    showTrack > 0.2 ? [] : [10, 10]
  );

  // When "watching how you got there" hits, animate crisp telemetry node dots along the path
  if (showTrack > 0.1) {
    ctx.save();
    ctx.globalAlpha = showTrack;
    for (let s = 1; s <= 5; s++) {
      const [px, py] = samplePathPoint(pathPts, s / 6);
      ctx.fillStyle = PAL.white;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.black;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const [cx, cy] = samplePathPoint(pathPts, curMove);
  const clickBounce = t >= 1.45 && t <= 1.75 ? 1 - Math.sin(norm(t, 1.45, 1.75) * Math.PI) * 0.20 : 1;
  drawCursorArrow(ctx, cx, cy, 1.2 * clickBounce, PAL.black, PAL.white);
}

// ============================================================================
// ACT 2 (8.15 -> 28.20s) — BOT STRAIGHT LINE VS HUMAN CURVE (ZERO AI BOXES!)
// ============================================================================
function drawAct2(ctx, t, bg) {
  ctx.drawImage(bg.whiteBg, 0, 0);
  drawTopProgress(ctx, t);

  // Caption Sequence 1: Bot ("A bot moves the mouse in a mathematically straight line / at a steady speed / and clicks the exact center pixel.")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'A', t: 8.22, bold: false },
        { text: 'bot', t: 8.38, bold: true },
        { text: 'moves', t: 8.70, bold: false },
        { text: 'the', t: 9.02, bold: false },
        { text: 'mouse', t: 9.20, bold: true },
      ],
      [
        { text: 'in', t: 9.58, bold: false },
        { text: 'a', t: 9.72, bold: false },
        { text: 'straight', t: 10.62, bold: true },
        { text: 'line', t: 11.05, bold: true },
      ],
    ],
    W * 0.5,
    240,
    t,
    { size: 72, tOut: 11.55 }
  );

  drawKineticLines(
    ctx,
    [
      [
        { text: 'at', t: 11.69, bold: false },
        { text: 'a', t: 11.82, bold: false },
        { text: 'steady', t: 11.98, bold: true },
        { text: 'speed', t: 12.35, bold: true },
      ],
      [
        { text: 'and', t: 12.94, bold: false },
        { text: 'clicks', t: 13.15, bold: false },
        { text: 'the', t: 13.45, bold: false },
      ],
      [
        { text: 'exact', t: 13.75, bold: true },
        { text: 'center', t: 14.20, bold: true },
        { text: 'pixel.', t: 14.68, bold: true },
      ],
    ],
    W * 0.5,
    215,
    t,
    { size: 68, tOut: 15.45 }
  );

  // Caption Sequence 2: Human ("A human? Your hand curves, wobbles, slows down right before the box, and clicks slightly off center.")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'A', t: 15.74, bold: false },
        { text: 'human?', t: 15.96, bold: true },
      ],
    ],
    W * 0.5,
    280,
    t,
    { size: 84, tOut: 16.55 }
  );

  drawKineticLines(
    ctx,
    [
      [
        { text: 'Your', t: 16.75, bold: false },
        { text: 'hand', t: 17.02, bold: false },
        { text: 'curves,', t: 17.36, bold: true },
        { text: 'wobbles,', t: 18.23, bold: true },
      ],
      [
        { text: 'slows', t: 19.18, bold: true },
        { text: 'down', t: 19.55, bold: true },
        { text: 'right', t: 19.92, bold: false },
      ],
      [
        { text: 'before', t: 20.22, bold: false },
        { text: 'the', t: 20.58, bold: false },
        { text: 'box', t: 20.75, bold: true },
      ],
    ],
    W * 0.5,
    215,
    t,
    { size: 68, tOut: 21.20 }
  );

  drawKineticLines(
    ctx,
    [
      [
        { text: 'and', t: 21.35, bold: false },
        { text: 'clicks', t: 21.62, bold: false },
        { text: 'slightly', t: 22.05, bold: false },
      ],
      [
        { text: 'off', t: 22.48, bold: true },
        { text: 'center.', t: 22.75, bold: true },
      ],
    ],
    W * 0.5,
    245,
    t,
    { size: 70, tOut: 23.40 }
  );

  // Caption Sequence 3: Punchline ("That tiny bit of messy imperfection is what proves you're real.")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'That', t: 23.59, bold: false },
        { text: 'tiny', t: 23.95, bold: false },
        { text: 'bit', t: 24.30, bold: false },
        { text: 'of', t: 24.55, bold: false },
      ],
      [
        { text: 'messy', t: 24.85, bold: true },
        { text: 'imperfection', t: 25.35, bold: true },
      ],
      [
        { text: 'is', t: 26.15, bold: false },
        { text: 'what', t: 26.35, bold: false },
        { text: 'proves', t: 26.62, bold: true },
        { text: "you're", t: 27.08, bold: true },
        { text: 'real.', t: 27.40, bold: true },
      ],
    ],
    W * 0.5,
    220,
    t,
    { size: 70 }
  );

  // Clean Open Coordinate Arena Card (subtle elevated white card on white grid — ZERO colored bottom boxes!)
  const ax = 80;
  const ay = 520;
  const aw = 920;
  const ah = 960;
  drawElevatedPanel(ctx, ax, ay, aw, ah, PAL.white, 30, 1, 1.0, PAL.hairline);

  // Subtle architectural grid inside arena
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.045)';
  ctx.lineWidth = 1;
  for (let gx = ax + 80; gx < ax + aw - 40; gx += 75) {
    ctx.beginPath();
    ctx.moveTo(gx, ay + 40);
    ctx.lineTo(gx, ay + ah - 40);
    ctx.stroke();
  }
  for (let gy = ay + 80; gy < ay + ah - 40; gy += 75) {
    ctx.beginPath();
    ctx.moveTo(ax + 40, gy);
    ctx.lineTo(ax + aw - 40, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Minimalist Target Box + Exact Center Crosshair
  drawElevatedPanel(ctx, TARGET_CX - 76, TARGET_CY - 76, 152, 152, PAL.surfaceSoft, 22, 1, 0, PAL.hairline);
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(TARGET_CX - 28, TARGET_CY);
  ctx.lineTo(TARGET_CX + 28, TARGET_CY);
  ctx.moveTo(TARGET_CX, TARGET_CY - 28);
  ctx.lineTo(TARGET_CX, TARGET_CY + 28);
  ctx.stroke();
  ctx.restore();

  const showHuman = t >= 15.74;

  // BOT STRAIGHT LINEAR PATH
  const botProg = clamp(norm(t, 8.8, 14.3));
  const botStrokeProg = botProg > 0.03 ? Math.max(0, botProg - 0.015) : botProg;
  const botCurX = lerp(BOT_START_X, TARGET_CX, botProg);
  const botCurY = lerp(BOT_START_Y, TARGET_CY, botProg);
  const botLineEndX = lerp(BOT_START_X, TARGET_CX, botStrokeProg);
  const botLineEndY = lerp(BOT_START_Y, TARGET_CY, botStrokeProg);

  ctx.save();
  ctx.globalAlpha = showHuman ? 0.16 : 1;
  ctx.strokeStyle = PAL.black;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(BOT_START_X, BOT_START_Y);
  ctx.lineTo(botLineEndX, botLineEndY);
  ctx.stroke();

  if (!showHuman) {
    for (let s = 1; s <= 5; s++) {
      const su = s / 6;
      if (botProg >= su) {
        ctx.fillStyle = PAL.black;
        ctx.beginPath();
        ctx.arc(lerp(BOT_START_X, TARGET_CX, su), lerp(BOT_START_Y, TARGET_CY, su), 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (botProg > 0.98) {
      drawCheckDot(ctx, TARGET_CX, TARGET_CY, 26, norm(t, 14.25, 14.8), PAL.ink, PAL.white);
      drawMonoTag(ctx, '0.00 px · EXACT CENTER', TARGET_CX - 85, TARGET_CY + 106, AE.expoOut(norm(t, 14.3, 14.9)));
    }
    drawCursorArrow(ctx, botCurX, botCurY, 1.15, PAL.black, PAL.white);
  }
  ctx.restore();

  // HUMAN CURVED + WOBBLY + DECELERATING PATH
  if (showHuman) {
    const hRaw = norm(t, 16.8, 22.4);
    const hEase = AE.quartOut(hRaw);
    const hStroke = hEase > 0.03 ? Math.max(0, hEase - 0.014) : hEase;
    const endX = TARGET_CX + 26;
    const endY = TARGET_CY - 18;

    strokePathProgress(ctx, ACT2_HUMAN_PATH, hStroke, PAL.black, 7.5);
    if (hEase > 0.97) {
      drawCheckDot(ctx, endX, endY, 26, norm(t, 22.35, 22.9), PAL.ink, PAL.white);
      drawMonoTag(ctx, 'OFF-CENTER (+26, -18)', endX - 65, endY + 106, AE.expoOut(norm(t, 22.45, 23.1)));
    }
    const [hx, hy] = samplePathPoint(ACT2_HUMAN_PATH, hEase);
    drawCursorArrow(ctx, hx, hy, 1.18, PAL.black, PAL.white);
  }

  // Minimal clean footer metadata inside bottom of arena (no separate colored boxes!)
  drawText(
    ctx,
    showHuman ? 'HUMAN TRAJECTORY · ORGANIC DECELERATION' : 'BOT TRAJECTORY · CONSTANT VELOCITY',
    ax + 44,
    ay + ah - 46,
    {
      font: '600 18px Inter600',
      tracking: 0.9,
      color: PAL.greyLight,
    }
  );
}

// ============================================================================
// ACT 3 (28.20 -> 43.55s) — PRE-CLICK SIGNALS -> MONOCHROME DARK DIAL (NO BOXES!)
// ============================================================================
function drawAct3(ctx, t, bg) {
  ctx.drawImage(bg.whiteBg, 0, 0);
  drawTopProgress(ctx, t);

  // Caption 1: 28.30 -> 31.65s ("And it starts judging you even before you touch the box.")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'And', t: 28.30, bold: false },
        { text: 'it', t: 28.50, bold: false },
        { text: 'starts', t: 28.68, bold: true },
        { text: 'judging', t: 29.10, bold: true },
        { text: 'you', t: 29.55, bold: false },
      ],
      [
        { text: 'even', t: 29.85, bold: false },
        { text: 'before', t: 30.15, bold: true },
        { text: 'you', t: 30.55, bold: false },
      ],
      [
        { text: 'touch', t: 30.78, bold: true },
        { text: 'the', t: 31.12, bold: false },
        { text: 'box.', t: 31.26, bold: true },
      ],
    ],
    W * 0.5,
    220,
    t,
    { size: 68, tOut: 31.70 }
  );

  // Caption 2: 31.90 -> 40.25s ("In a split second, it quietly checks...")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'In', t: 31.90, bold: false },
        { text: 'a', t: 32.05, bold: false },
        { text: 'split', t: 32.22, bold: true },
        { text: 'second,', t: 32.58, bold: true },
      ],
      [
        { text: 'it', t: 33.26, bold: false },
        { text: 'quietly', t: 33.48, bold: false },
        { text: 'checks', t: 33.90, bold: true },
      ],
    ],
    W * 0.5,
    255,
    t,
    { size: 72, tOut: 40.25 }
  );

  // Caption 3: 40.40 -> 43.55s ("turning all of that into a hidden trust score.")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'turning', t: 40.40, bold: false },
        { text: 'all', t: 40.78, bold: false },
        { text: 'of', t: 41.00, bold: false },
        { text: 'that', t: 41.18, bold: false },
      ],
      [
        { text: 'into', t: 41.48, bold: false },
        { text: 'a', t: 41.72, bold: false },
        { text: 'hidden', t: 41.88, bold: true },
        { text: 'trust', t: 42.32, bold: true },
        { text: 'score.', t: 42.72, bold: true },
      ],
    ],
    W * 0.5,
    255,
    t,
    { size: 72 }
  );

  // Pre-Click Browser Session Preview (28.20 -> 34.10s) so zero white-space void appears during Caption 1!
  if (t < 34.3) {
    const preIn = AE.expoOut(norm(t, 28.25, 28.95));
    const preOut = AE.whip(norm(t, 33.55, 34.15));
    const preAlpha = preIn * (1 - preOut);
    if (preAlpha > 0.01) {
      const bx = 120;
      const bw = 840;
      const bh = 680;
      const by = 570 + (1 - preIn) * 36 - preOut * 44;

      drawElevatedPanel(ctx, bx, by, bw, bh, PAL.white, 26, preAlpha, 1.0, PAL.hairline);

      ctx.save();
      ctx.globalAlpha = preAlpha;

      // Minimal browser top bar + divider
      ctx.fillStyle = PAL.ghostLine;
      for (let d = 0; d < 3; d++) {
        ctx.beginPath();
        ctx.arc(bx + 42 + d * 24, by + 38, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = PAL.surfaceSoft;
      ctx.beginPath();
      ctx.roundRect(bx + 130, by + 22, bw - 170, 32, 16);
      ctx.fill();
      drawText(ctx, 'session-verify.internal/check', bx + 154, by + 39, {
        font: '500 17px Inter500',
        tracking: 0,
        color: PAL.greyLight,
      });

      ctx.strokeStyle = PAL.hairline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, by + 76);
      ctx.lineTo(bx + bw, by + 76);
      ctx.stroke();

      // Page skeleton lines + live monochrome scan sweep
      const scanT = norm(t, 28.6, 33.5);
      const scanY = by + 100 + Math.sin(scanT * Math.PI * 1.5) * 180 + 180;
      ctx.fillStyle = PAL.surfaceSoft;
      ctx.beginPath();
      ctx.roundRect(bx + 54, by + 118, 420, 26, 8);
      ctx.roundRect(bx + 54, by + 162, 660, 18, 6);
      ctx.roundRect(bx + 54, by + 194, 580, 18, 6);
      ctx.roundRect(bx + 54, by + 226, 480, 18, 6);
      ctx.fill();

      // Horizontal monochrome telemetry scan bar
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 40, scanY);
      ctx.lineTo(bx + bw - 40, scanY);
      ctx.stroke();

      // Untouched reCAPTCHA box inside page ("before you touch the box")
      const wbx = bx + 90;
      const wby = by + 350;
      const wbw = 660;
      const wbh = 164;
      drawElevatedPanel(ctx, wbx, wby, wbw, wbh, PAL.white, 20, 1, 0.45, PAL.hairline);
      drawElevatedPanel(ctx, wbx + 42, wby + 44, 76, 76, PAL.white, 12, 1, 0, PAL.ghostLine);
      drawText(ctx, "I'm not a robot", wbx + 146, wby + 82, {
        font: '600 34px Inter600',
        tracking: -0.7,
        color: PAL.ink,
      });

      // Live idle status pill inside bottom of page
      drawMonoTag(ctx, '0 CLICKS · PRE-CLICK TELEMETRY ACTIVE', bx + bw * 0.5, by + bh - 68, 1);

      ctx.restore();
    }
  }

  // Clean InsiderForce-style Monochrome Bullet List directly on white dotted canvas (NO colored boxes!)
  const items = [
    { label: 'How you scrolled down', sub: 'Natural inertia & reading pauses', t0: 34.1, icon: 'scroll' },
    { label: 'Your browser cookies', sub: 'Session age & normal history', t0: 36.14, icon: 'cookie' },
    { label: 'Device behavior', sub: 'Hardware clock, screen & touch', t0: 37.42, icon: 'device' },
  ];

  const collapse = AE.whip(norm(t, 40.2, 40.85));
  const listAlpha = 1 - collapse;
  if (listAlpha > 0.01) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const enter = AE.expoOut(norm(t, it.t0, it.t0 + 0.45));
      if (enter <= 0.01) continue;
      const y = 620 + i * 215 + (1 - enter) * 32 - collapse * 45;
      const a = enter * listAlpha;

      // Crisp monochrome glyph circle (black stroke/fill, zero box around text!)
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = PAL.black;
      ctx.lineWidth = 3.5;
      const ix = 165;
      if (it.icon === 'scroll') {
        ctx.beginPath();
        ctx.roundRect(ix - 20, y - 30, 40, 60, 20);
        ctx.stroke();
        ctx.fillStyle = PAL.black;
        ctx.beginPath();
        ctx.roundRect(ix - 3, y - 16, 6, 14, 3);
        ctx.fill();
      } else if (it.icon === 'cookie') {
        ctx.beginPath();
        ctx.arc(ix, y, 27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ix, y, 10, 0, Math.PI * 2);
        ctx.fillStyle = PAL.black;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(ix - 22, y - 32, 44, 64, 9);
        ctx.stroke();
        ctx.fillStyle = PAL.black;
        ctx.fillRect(ix - 8, y + 20, 16, 4);
      }
      ctx.restore();

      drawText(ctx, it.label, 232, y - 16, {
        font: '700 44px Inter700',
        tracking: -1.1,
        color: PAL.black,
        alpha: a,
      });
      drawText(ctx, it.sub, 232, y + 32, {
        font: '500 28px Inter500',
        tracking: -0.5,
        color: PAL.grey,
        alpha: a,
      });
    }
  }

  // Monochrome Dark Circular/Capsule Hub (mirroring 5 Secret ChatGPT Codes dark circular gauge!)
  if (t >= 40.25) {
    const scIn = AE.expoOut(norm(t, 40.35, 41.25));
    const scoreVal = AE.expoOut(norm(t, 40.6, 42.8)) * 0.92;
    const cx = W * 0.5;
    const cy = 960;
    const r = lerp(240, 305, scIn);

    // Floating monochrome dark studio disc with realistic soft shadow
    ctx.save();
    ctx.globalAlpha = scIn;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp monochrome arc gauge inside dark disc
    ctx.save();
    ctx.globalAlpha = scIn;
    ctx.strokeStyle = PAL.darkMuted;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 44, -Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    ctx.strokeStyle = PAL.white;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 44, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * scoreVal);
    ctx.stroke();
    ctx.restore();

    drawText(ctx, 'TRUST SCORE', cx, cy - 82, {
      font: '600 22px Inter600',
      tracking: 2.0,
      color: PAL.ghostLine,
      align: 'center',
      alpha: scIn,
    });
    drawText(ctx, scoreVal.toFixed(2), cx, cy + 12, {
      font: '900 132px Inter900',
      tracking: -4.0,
      color: PAL.white,
      align: 'center',
      alpha: scIn,
    });
    drawText(ctx, 'PASS THRESHOLD 0.50', cx, cy + 108, {
      font: '500 20px Inter500',
      tracking: 0.8,
      color: PAL.greyLight,
      align: 'center',
      alpha: scIn,
    });
  }
}

// ============================================================================
// ACT 4 (43.55 -> 58.35s) — PURE WHITE + MONOCHROME CAPTCHA + LEFT BULLETS
// ============================================================================
function drawAct4(ctx, t, bg) {
  ctx.drawImage(bg.whiteBg, 0, 0);
  drawTopProgress(ctx, t);

  // Caption 1: 43.66 -> 48.20s ("So, why do you still get stuck picking out blurry traffic lights and crosswalks?")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'So,', t: 43.66, bold: false },
        { text: 'why', t: 44.05, bold: true },
        { text: 'do', t: 44.32, bold: false },
        { text: 'you', t: 44.48, bold: false },
      ],
      [
        { text: 'still', t: 44.68, bold: false },
        { text: 'get', t: 45.00, bold: false },
        { text: 'stuck', t: 45.22, bold: true },
        { text: 'picking', t: 45.65, bold: false },
        { text: 'out', t: 45.96, bold: false },
      ],
      [
        { text: 'blurry', t: 46.18, bold: true },
        { text: 'traffic', t: 46.60, bold: true },
        { text: 'lights', t: 47.02, bold: true },
      ],
      [
        { text: 'and', t: 47.35, bold: false },
        { text: 'crosswalks?', t: 47.55, bold: true },
      ],
    ],
    W * 0.5,
    185,
    t,
    { size: 60, lineHeight: 72, tOut: 48.25 }
  );

  // Caption 2 (48.45 -> 51.05s): "That only pops up when the system isn't sure,"
  drawKineticLines(
    ctx,
    [
      [
        { text: 'That', t: 48.45, bold: false },
        { text: 'only', t: 48.72, bold: false },
        { text: 'pops', t: 49.02, bold: true },
        { text: 'up', t: 49.30, bold: true },
      ],
      [
        { text: 'when', t: 49.55, bold: false },
        { text: 'the', t: 49.78, bold: false },
        { text: 'system', t: 49.95, bold: true },
        { text: "isn't", t: 50.32, bold: true },
        { text: 'sure,', t: 50.62, bold: true },
      ],
    ],
    W * 0.5,
    245,
    t,
    { size: 68, tOut: 51.00 }
  );

  // Caption 3 (51.15 -> 58.35s): "like if you're using a VPN, incognito mode, or you somehow moved your mouse a little too perfectly."
  drawKineticLines(
    ctx,
    [
      [
        { text: 'Why', t: 51.15, bold: false },
        { text: 'it', t: 51.38, bold: false },
        { text: 'doubts', t: 51.60, bold: true },
        { text: 'you:', t: 52.00, bold: true },
      ],
    ],
    W * 0.5,
    255,
    t,
    { size: 78 }
  );

  // Split Layout Shift at 51.10s (CAPTCHA slides cleanly to the right column!)
  const split = AE.expoOut(norm(t, 51.10, 51.85));
  const cw = lerp(740, 510, split);
  const cx = lerp((W - 740) * 0.5, 515, split);
  const cy = lerp(495, 505, split);
  const gridPad = lerp(20, 14, split);
  const innerSz = cw - gridPad * 2;
  const headerH = lerp(128, 94, split);
  const gridTopGap = lerp(14, 10, split);
  const footerH = lerp(66, 48, split);
  const ch = gridPad + headerH + gridTopGap + innerSz + gridTopGap + footerH + gridPad * 0.6;

  drawElevatedPanel(ctx, cx, cy, cw, ch, PAL.white, 22, 1, 1.0, PAL.hairline);

  // Original Google reCAPTCHA Blue Header — aligned flush left/right with the 3x3 grid!
  const hx = cx + gridPad;
  const hy = cy + gridPad;
  ctx.save();
  ctx.fillStyle = PAL.captchaBlue;
  ctx.beginPath();
  ctx.roundRect(hx, hy, innerSz, headerH, lerp(12, 9, split));
  ctx.fill();
  drawText(ctx, 'SELECT ALL SQUARES WITH', hx + lerp(26, 18, split), hy + headerH * 0.34, {
    font: `600 ${Math.round(lerp(15, 11, split))}px Inter600`,
    tracking: 0.9,
    color: PAL.captchaBlueLight,
  });
  drawText(ctx, 'Traffic lights & crosswalks', hx + lerp(26, 18, split), hy + headerH * 0.68, {
    font: `800 ${Math.round(lerp(31, 22, split))}px Inter800`,
    tracking: -0.6,
    color: PAL.white,
  });
  ctx.restore();

  const gx = cx + gridPad;
  const gy = hy + headerH + gridTopGap;
  const gap = lerp(8, 5, split);
  const cell = (innerSz - gap * 2) / 3;
  const sharpMix = AE.expoOut(norm(t, 46.8, 49.6));

  const targets = [
    { r: 0, c: 2, t0: 46.1 },
    { r: 1, c: 2, t0: 46.6 },
    { r: 2, c: 0, t0: 47.1 },
    { r: 2, c: 1, t0: 47.6 },
  ];

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const tx = gx + c * (cell + gap);
      const ty = gy + r * (cell + gap);
      const sx = (c / 3) * bg.photoSharp.width;
      const sy = (r / 3) * bg.photoSharp.height;
      const sw = bg.photoSharp.width / 3;
      const sh = bg.photoSharp.height / 3;

      const hit = targets.find((tg) => tg.r === r && tg.c === c);
      const pickP = hit ? AE.settle(norm(t, hit.t0, hit.t0 + 0.35)) : 0;

      // Subtle aligned cell backdrop so shrunk selected tiles stay cleanly aligned on the 3x3 grid
      ctx.save();
      ctx.fillStyle = '#F1F3F4';
      ctx.beginPath();
      ctx.roundRect(tx, ty, cell, cell, lerp(6, 4, split));
      ctx.fill();
      ctx.restore();

      const inset = lerp(0, cell * 0.075, pickP);
      const ix = tx + inset;
      const iy = ty + inset;
      const iw = cell - inset * 2;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(ix, iy, iw, iw, lerp(6, 4, split));
      ctx.clip();
      ctx.drawImage(bg.photoBlurry, sx, sy, sw, sh, ix, iy, iw, iw);
      if (sharpMix > 0.01) {
        ctx.globalAlpha = sharpMix;
        ctx.drawImage(bg.photoSharp, sx, sy, sw, sh, ix, iy, iw, iw);
      }
      ctx.restore();

      // Authentic blue checkmark badge cleanly seated inside the top-left of the cell
      if (pickP > 0.1) {
        const br = lerp(16, 11.5, split);
        const bxPos = tx + br * 0.92;
        const byPos = ty + br * 0.92;
        ctx.save();
        ctx.fillStyle = PAL.white;
        ctx.beginPath();
        ctx.arc(bxPos, byPos, br + 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawCheckDot(ctx, bxPos, byPos, br, pickP, PAL.captchaBlue, PAL.white, PAL.white);
      }
    }
  }

  // Clean aligned CAPTCHA bottom bar with authentic blue VERIFY button
  const fy = gy + innerSz + gridTopGap;
  ctx.save();
  ctx.strokeStyle = PAL.hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(gx, fy);
  ctx.lineTo(gx + innerSz, fy);
  ctx.stroke();

  // Subtle refresh & info icons aligned left
  const iconY = fy + footerH * 0.56;
  ctx.strokeStyle = PAL.greyLight;
  ctx.lineWidth = lerp(2.8, 2.2, split);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(gx + lerp(18, 13, split), iconY, lerp(11, 8, split), -Math.PI * 0.7, Math.PI * 0.65);
  ctx.stroke();

  // Blue VERIFY button aligned flush right with grid edge
  const btnW = lerp(146, 102, split);
  const btnH = lerp(46, 34, split);
  const btnX = gx + innerSz - btnW;
  const btnY = fy + (footerH - btnH) * 0.58;
  ctx.fillStyle = PAL.captchaBlue;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, lerp(8, 6, split));
  ctx.fill();
  drawText(ctx, 'VERIFY', btnX + btnW * 0.5, btnY + btnH * 0.52, {
    font: `700 ${Math.round(lerp(17, 13, split))}px Inter700`,
    tracking: 0.8,
    align: 'center',
    color: PAL.white,
  });
  ctx.restore();

  // Left Column Clean Monochrome Reasons (NO boxes! Direct text + monochrome ✕ icon on white grid!)
  if (t >= 51.15) {
    const flags = [
      { l1: 'Using a', l2: 'VPN', t0: 51.45 },
      { l1: 'Incognito', l2: 'mode', t0: 53.16 },
      { l1: 'Moved too', l2: 'perfectly', t0: 55.20 },
    ];
    for (let i = 0; i < flags.length; i++) {
      const f = flags[i];
      const p = AE.expoOut(norm(t, f.t0, f.t0 + 0.45));
      if (p <= 0.01) continue;
      const fy = 590 + i * 195 + (1 - p) * 28;
      // Crisp monochrome ✕ circle
      ctx.save();
      ctx.globalAlpha = p;
      ctx.strokeStyle = PAL.black;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(100, fy, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(92, fy - 8);
      ctx.lineTo(108, fy + 8);
      ctx.moveTo(108, fy - 8);
      ctx.lineTo(92, fy + 8);
      ctx.stroke();
      ctx.restore();

      drawText(ctx, f.l1, 142, fy - 18, { font: '500 34px Inter500', tracking: -0.8, color: PAL.grey, alpha: p });
      drawText(ctx, f.l2, 142, fy + 24, { font: '800 42px Inter800', tracking: -1.1, color: PAL.black, alpha: p });
    }
  }

  // Bottom status tag during uncertain moment
  if (t >= 48.5 && t < 51.2) {
    const tagP = AE.expoOut(norm(t, 48.6, 49.3)) * (1 - AE.whip(norm(t, 50.85, 51.15)));
    drawMonoTag(ctx, 'TRUST SCORE: 0.42 · UNCERTAIN', W * 0.5, 1508, tagP);
  }
}

// ============================================================================
// ACT 5 (58.35 -> 65.00s) — CLEAN MONOCHROME STUDIO FINALE
// ============================================================================
function drawAct5(ctx, t, bg) {
  ctx.drawImage(bg.whiteBg, 0, 0);
  drawTopProgress(ctx, t);

  // Sleek Minimal Monochrome Verification Orb (floating cleanly on white grid)
  const orbIn = AE.expoOut(norm(t, 58.5, 59.3));
  const chkCX = W * 0.5;
  const chkCY = 520;
  drawElevatedPanel(ctx, chkCX - 140, chkCY - 140, 280, 280, PAL.white, 140, orbIn, 1.0, PAL.hairline);

  const passP = norm(t, 61.95, 62.75);
  drawCheckDot(ctx, chkCX, chkCY, 76, passP, PAL.ink, PAL.white, PAL.hairline);

  const glideP = AE.quartOut(norm(t, 59.6, 61.95));
  const glideStroke = glideP > 0.03 ? Math.max(0, glideP - 0.015) : glideP;
  strokePathProgress(ctx, ACT5_PATH, glideStroke, PAL.black, 6.5);
  const [fx, fy] = samplePathPoint(ACT5_PATH, glideP);
  drawCursorArrow(ctx, fx, fy, 1.18, PAL.black, PAL.white);

  if (passP > 0.3) {
    drawMonoTag(ctx, 'HUMAN VERIFIED', chkCX, 730, AE.expoOut(norm(t, 62.1, 62.7)));
  }

  // Word-by-word Finale Kinetic Caption ("Basically, the only way to pass the robot test is to be just messy enough to look human.")
  drawKineticLines(
    ctx,
    [
      [
        { text: 'Basically,', t: 58.46, bold: false },
        { text: 'the', t: 59.30, bold: false },
        { text: 'only', t: 59.50, bold: false },
        { text: 'way', t: 59.78, bold: false },
      ],
      [
        { text: 'to', t: 60.05, bold: false },
        { text: 'pass', t: 60.22, bold: true },
        { text: 'the', t: 60.55, bold: false },
        { text: 'robot', t: 60.75, bold: true },
        { text: 'test', t: 61.12, bold: true },
      ],
    ],
    W * 0.5,
    930,
    t,
    { size: 68, tOut: 61.55 }
  );

  drawKineticLines(
    ctx,
    [
      [
        { text: 'is', t: 61.71, bold: false },
        { text: 'to', t: 61.88, bold: false },
        { text: 'be', t: 62.04, bold: false },
        { text: 'just', t: 62.22, bold: false },
      ],
      [
        { text: 'messy', t: 62.55, bold: true },
        { text: 'enough', t: 62.98, bold: true },
      ],
      [
        { text: 'to', t: 63.48, bold: false },
        { text: 'look', t: 63.70, bold: true },
        { text: 'human.', t: 64.02, bold: true },
      ],
    ],
    W * 0.5,
    930,
    t,
    { size: 80 }
  );
}

// ============================================================================
// CLEAN 60 FPS TRANSITIONS (ZERO DOUBLE-GHOSTING)
// ============================================================================
function txWhipSlide(ctx, bufA, bufB, p, axis = 'y') {
  const ease = AE.whip(clamp(p));
  ctx.save();
  ctx.globalAlpha = 1;
  if (axis === 'x') {
    const off = W * ease;
    ctx.drawImage(bufA, -off, 0);
    ctx.drawImage(bufB, W - off, 0);
  } else {
    const off = H * ease;
    ctx.drawImage(bufA, 0, -off);
    ctx.drawImage(bufB, 0, H - off);
  }
  ctx.restore();
}

function txIrisWipe(ctx, bufA, bufB, p, cx = W * 0.5, cy = H * 0.5) {
  const ease = AE.whip(clamp(p));
  ctx.drawImage(bufA, 0, 0);
  const r = Math.max(1, ease * 2300);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(bufB, 0, 0);
  ctx.restore();
}

function txSplitCurtain(ctx, bufA, bufB, p) {
  const ease = AE.whip(clamp(p));
  ctx.drawImage(bufA, 0, 0);
  const halfH = (H * 0.5) * ease;
  if (halfH > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, H * 0.5 - halfH, W, halfH * 2);
    ctx.clip();
    ctx.drawImage(bufB, 0, 0);
    ctx.restore();
    ctx.fillStyle = PAL.black;
    ctx.fillRect(0, H * 0.5 - halfH, W, 3);
    ctx.fillRect(0, H * 0.5 + halfH - 3, W, 3);
  }
}

function renderActAt(ctx, bg, t) {
  if (t < 8.15) drawAct1(ctx, t, bg);
  else if (t < 28.20) drawAct2(ctx, t, bg);
  else if (t < 43.55) drawAct3(ctx, t, bg);
  else if (t < 58.35) drawAct4(ctx, t, bg);
  else drawAct5(ctx, t, bg);
}

const BOUNDARIES = [
  { at: 8.15, style: 'whipX' },
  { at: 28.20, style: 'split' },
  { at: 43.55, style: 'iris', cx: 540, cy: 960 },
  { at: 58.35, style: 'whipY' },
];
const TR = 0.34;

function composeFrame(ctx, ctxA, ctxB, bufA, bufB, bg, t) {
  const bnd = BOUNDARIES.find((b) => Math.abs(t - b.at) < TR * 0.5);
  if (bnd) {
    const p = norm(t, bnd.at - TR * 0.5, bnd.at + TR * 0.5);
    renderActAt(ctxA, bg, Math.min(bnd.at - 0.01, t));
    renderActAt(ctxB, bg, Math.max(bnd.at + 0.01, t));
    if (bnd.style === 'whipX') txWhipSlide(ctx, bufA, bufB, p, 'x');
    else if (bnd.style === 'whipY') txWhipSlide(ctx, bufA, bufB, p, 'y');
    else if (bnd.style === 'iris') txIrisWipe(ctx, bufA, bufB, p, bnd.cx, bnd.cy);
    else txSplitCurtain(ctx, bufA, bufB, p);
  } else {
    renderActAt(ctx, bg, t);
  }

  if (t > 64.5) {
    ctx.fillStyle = `rgba(255, 255, 255, ${norm(t, 64.5, 65.0) * 0.60})`;
    ctx.fillRect(0, 0, W, H);
  }
}

async function main() {
  const tStart = Date.now();
  const bg = await prepareAssets();
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  ctxA.imageSmoothingEnabled = true;
  ctxA.imageSmoothingQuality = 'high';

  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');
  ctxB.imageSmoothingEnabled = true;
  ctxB.imageSmoothingQuality = 'high';

  if (QC_MODE) {
    fs.mkdirSync('tmp_qc_robot', { recursive: true });
    const samples = [1.85, 7.60, 14.80, 23.10, 29.95, 38.80, 47.90, 56.50, 64.20];
    for (const st of samples) {
      composeFrame(ctx, ctxA, ctxB, bufA, bufB, bg, st);
      fs.writeFileSync(`tmp_qc_robot/f_${st.toFixed(2).replace('.', '_')}.jpg`, canvas.toBuffer('image/jpeg', 94));
    }
    console.log(`QC exported ${samples.length} frames in ${((Date.now() - tStart) / 1000).toFixed(2)}s`);
    return;
  }

  if (BENCH_ONLY) {
    const samples = [1.85, 7.60, 14.80, 23.10, 38.80, 47.90, 56.50, 64.20];
    const b0 = Date.now();
    for (let r = 0; r < 5; r++) {
      for (const st of samples) {
        composeFrame(ctx, ctxA, ctxB, bufA, bufB, bg, st);
        ctx.getImageData(0, 0, W, H);
      }
    }
    const el = (Date.now() - b0) / 1000;
    const fps = (samples.length * 5) / el;
    console.log(`BENCH: ${samples.length * 5} frames in ${el.toFixed(2)}s -> ${fps.toFixed(2)} fps (est ${(TOTAL_FRAMES / fps).toFixed(1)}s for 60fps)`);
    return;
  }

  const encArgs = [
    '-y', '-v', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
    '-i', AUDIO_WAV,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-threads', '3',
    '-profile:v', 'high',
    '-level:v', '4.2',
    '-pix_fmt', 'yuv420p',
    '-crf', '16',
    '-maxrate', '5000k',
    '-bufsize', '10000k',
    '-g', String(FPS * 2),
    '-keyint_min', String(FPS),
    '-bf', '2',
    '-vsync', 'passthrough',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-movflags', '+faststart',
    '-shortest',
    OUT_MP4,
  ];

  const encoder = spawn('ffmpeg', encArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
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

  for (let frameIdx = 0; frameIdx < TOTAL_FRAMES; frameIdx++) {
    const t = frameIdx / FPS;
    composeFrame(ctx, ctxA, ctxB, bufA, bufB, bg, t);
    const outRaw = ctx.getImageData(0, 0, W, H).data;
    if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
      await waitDrain();
    }
    const done = frameIdx + 1;
    if (done % 600 === 0 || done === TOTAL_FRAMES) {
      const el = ((Date.now() - tStart) / 1000).toFixed(1);
      const fps = (done / Math.max(0.1, Number(el))).toFixed(2);
      console.log(`[Robot 9:16 60fps] ${done}/${TOTAL_FRAMES} (${((done / TOTAL_FRAMES) * 100).toFixed(0)}%) in ${el}s [${fps} fps]`);
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
    encoder.on('error', reject);
  });

  const stat = fs.statSync(OUT_MP4);
  console.log(`COMPLETE: ${OUT_MP4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${TOTAL_FRAMES} frames @ ${FPS}fps in ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
