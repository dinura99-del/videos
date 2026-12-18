#!/usr/bin/env node
/**
 * WHY YOUR TO-DO LIST KEEPS GROWING — Editorial After Effects 16:9 Master Renderer
 * 1920×1080 @ 30fps (13,950 frames · 465.000s)
 */
import { createCanvas } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { AE, FPS, H, PAL, S, TOTAL_FRAMES, W, clamp, createBackdrops, lerp, norm } from './long_v3/core.mjs';
import { drawScene01, drawScene02, drawScene03, drawScene04 } from './long_v3/scenes_1_4.mjs';
import { drawScene05, drawScene06, drawScene07, drawScene08 } from './long_v3/scenes_5_8.mjs';
import { drawScene09, drawScene10, drawScene11 } from './long_v3/scenes_9_11.mjs';

const BENCH_ONLY = process.argv.includes('--bench');
const QC_MODE = process.argv.includes('--qc');
const OUT_IDX = process.argv.indexOf('--out');
const OUT_MP4 = OUT_IDX !== -1 ? process.argv[OUT_IDX + 1] : 'public/assets/made_by_mia_todo_long_16x9.mp4';
const PART_IDX = process.argv.indexOf('--part');
const PART = PART_IDX !== -1 ? Number(process.argv[PART_IDX + 1]) : -1; // 0, 1, or 2 (each 4650 frames)
const AUDIO_WAV = 'tmp_long/audio_final.wav';

function renderSceneAt(ctx, bg, t) {
  if (t < S[2].start) drawScene01(ctx, t, bg);
  else if (t < S[3].start) drawScene02(ctx, t, bg);
  else if (t < S[4].start) drawScene03(ctx, t, bg);
  else if (t < S[5].start) drawScene04(ctx, t, bg);
  else if (t < S[6].start) drawScene05(ctx, t, bg);
  else if (t < S[7].start) drawScene06(ctx, t, bg);
  else if (t < S[8].start) drawScene07(ctx, t, bg);
  else if (t < S[9].start) drawScene08(ctx, t, bg);
  else if (t < S[10].start) drawScene09(ctx, t, bg);
  else if (t < S[11].start) drawScene10(ctx, t, bg);
  else drawScene11(ctx, t, bg);
}

// 1. After Effects Whip-Pan Slide with 3-tap velocity-proportional motion blur
function txWhipSlide(ctx, bufA, bufB, p, axis = 'x') {
  const ease = AE.whip(clamp(p));
  const vel = Math.sin(clamp(p) * Math.PI); // Peak blur mid-travel
  const blurSpan = Math.round(vel * 42);
  ctx.clearRect(0, 0, W, H);

  const taps = blurSpan > 4 ? [-1, -0.45, 0, 0.45, 1] : [0];
  const weights = taps.length === 1 ? [1] : [0.14, 0.22, 0.28, 0.22, 0.14];

  for (let i = 0; i < taps.length; i++) {
    ctx.save();
    ctx.globalAlpha = weights[i];
    const jitter = taps[i] * blurSpan;
    if (axis === 'x') {
      const off = Math.round(W * ease + jitter);
      ctx.drawImage(bufA, -off, 0);
      ctx.drawImage(bufB, W - off, 0);
    } else {
      const off = Math.round(H * ease + jitter);
      ctx.drawImage(bufA, 0, -off);
      ctx.drawImage(bufB, 0, H - off);
    }
    ctx.restore();
  }
}

// 2. Iris Mask Wipe (circular editorial reveal from focal center)
function txIrisWipe(ctx, bufA, bufB, p, cx = W * 0.5, cy = H * 0.5) {
  const ease = AE.whip(clamp(p));
  ctx.drawImage(bufA, 0, 0);
  const r = Math.max(1, ease * 2250);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(bufB, 0, 0);
  ctx.restore();
}

// 3. Split Curtain Reveal (scene splits horizontally or vertically around center)
function txSplitCurtain(ctx, bufA, bufB, p, accent = PAL.studio) {
  const ease = AE.whip(clamp(p));
  ctx.drawImage(bufA, 0, 0);
  const halfW = (W * 0.5) * ease;
  if (halfW > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(W * 0.5 - halfW, 0, halfW * 2, H);
    ctx.clip();
    ctx.drawImage(bufB, 0, 0);
    ctx.restore();

    // Subtle crisp accent seam lines on parting edge
    ctx.fillStyle = accent;
    ctx.fillRect(W * 0.5 - halfW, 0, 4, H);
    ctx.fillRect(W * 0.5 + halfW - 4, 0, 4, H);
  }
}

// 4. Match-Zoom Crossfade (camera pushes seamlessly into next chapter)
function txMatchZoom(ctx, bufA, bufB, p) {
  const ease = AE.expoOut(clamp(p));
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 1 - ease;
  const sA = lerp(1.0, 1.08, ease);
  ctx.translate(W * 0.5, H * 0.5);
  ctx.scale(sA, sA);
  ctx.drawImage(bufA, -W * 0.5, -H * 0.5);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = ease;
  const sB = lerp(0.94, 1.0, ease);
  ctx.translate(W * 0.5, H * 0.5);
  ctx.scale(sB, sB);
  ctx.drawImage(bufB, -W * 0.5, -H * 0.5);
  ctx.restore();
}

// Varied transitions — never repeating the same transition consecutively
const BOUNDARIES = [
  { at: S[2].start, style: 'whipX' },
  { at: S[3].start, style: 'iris', cx: 1480, cy: 560 },
  { at: S[4].start, style: 'split', col: PAL.rose },
  { at: S[5].start, style: 'zoom' },
  { at: S[6].start, style: 'whipY' },
  { at: S[7].start, style: 'iris', cx: 960, cy: 540 },
  { at: S[8].start, style: 'split', col: PAL.amber },
  { at: S[9].start, style: 'whipX' },
  { at: S[10].start, style: 'zoom' },
  { at: S[11].start, style: 'iris', cx: 1552, cy: 505 },
];
const TR = 0.42;

function composeFrame(ctx, ctxA, ctxB, bufA, bufB, bg, t) {
  const bnd = BOUNDARIES.find((b) => Math.abs(t - b.at) < TR * 0.5);
  if (bnd) {
    const p = norm(t, bnd.at - TR * 0.5, bnd.at + TR * 0.5);
    renderSceneAt(ctxA, bg, Math.min(bnd.at - 0.01, t));
    renderSceneAt(ctxB, bg, Math.max(bnd.at + 0.01, t));
    if (bnd.style === 'whipX') txWhipSlide(ctx, bufA, bufB, p, 'x');
    else if (bnd.style === 'whipY') txWhipSlide(ctx, bufA, bufB, p, 'y');
    else if (bnd.style === 'iris') txIrisWipe(ctx, bufA, bufB, p, bnd.cx, bnd.cy);
    else if (bnd.style === 'split') txSplitCurtain(ctx, bufA, bufB, p, bnd.col);
    else txMatchZoom(ctx, bufA, bufB, p);
  } else {
    renderSceneAt(ctx, bg, t);
  }

  if (t > 464.35) {
    ctx.fillStyle = `rgba(245, 244, 240, ${norm(t, 464.35, 465.0) * 0.72})`;
    ctx.fillRect(0, 0, W, H);
  }
}

async function main() {
  const tStart = Date.now();
  const bg = createBackdrops();
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const bufA = createCanvas(W, H);
  const ctxA = bufA.getContext('2d');
  const bufB = createCanvas(W, H);
  const ctxB = bufB.getContext('2d');

  if (QC_MODE) {
    fs.mkdirSync('tmp_qc_v3', { recursive: true });
    // 22 frames covering every scene & beat (including boundary transition checks)
    const samples = [
      4.5, 11.2, 31.0, // S01 (Morning, 9PM Dark, Sleep Lab dock)
      40.5, 57.5,      // S02 (Roles/1->3, Berlin Cafe)
      69.0, 96.0,      // S03 (Waiter slips, Open tabs)
      109.0, 122.0, 148.0, // S04 (Memory drop, 2/3 pull, Plan closed)
      162.0,           // S05 (11 lines bridge)
      180.0, 195.0, 222.0, // S06 (Cowan washer, Email loop, 2025 AI +20/-19)
      252.0, 273.0,    // S07 (Postcard Gantt, Planning Fallacy 34 vs 55)
      298.0, 323.0,    // S08 (47s study + MS pings, Attention residue)
      354.0, 374.5,    // S09 (Noticing, 4000-week mosaic + Choosing)
      392.0, 434.0,    // S10 (12k diaries, Sleep lab -9m)
      461.0,           // S11 (Good day even with 11 things left)
    ];
    for (const st of samples) {
      composeFrame(ctx, ctxA, ctxB, bufA, bufB, bg, st);
      fs.writeFileSync(`tmp_qc_v3/f_${String(Math.round(st)).padStart(3, '0')}.jpg`, canvas.toBuffer('image/jpeg', 90));
    }
    console.log(`QC exported ${samples.length} frames in ${((Date.now() - tStart) / 1000).toFixed(2)}s`);
    return;
  }

  if (BENCH_ONLY) {
    const samples = [4, 12, 31, 41, 70, 122, 162, 195, 252, 298, 355, 392, 434, 461];
    const b0 = Date.now();
    for (let r = 0; r < 3; r++) {
      for (const st of samples) {
        composeFrame(ctx, ctxA, ctxB, bufA, bufB, bg, st);
        ctx.getImageData(0, 0, W, H);
      }
    }
    const el = (Date.now() - b0) / 1000;
    const fps = (samples.length * 3) / el;
    console.log(`BENCH: ${(samples.length * 3)} frames in ${el.toFixed(2)}s -> ${fps.toFixed(2)} fps (est ${(TOTAL_FRAMES / fps / 60).toFixed(1)} min)`);
    return;
  }

  let fStart = 0;
  let fEnd = TOTAL_FRAMES;
  let targetOut = OUT_MP4;
  let isPart = false;
  if (PART >= 0 && PART <= 2) {
    isPart = true;
    const chunk = Math.ceil(TOTAL_FRAMES / 3); // 4650 frames per chunk (~155s per chunk)
    fStart = PART * chunk;
    fEnd = Math.min(TOTAL_FRAMES, (PART + 1) * chunk);
    targetOut = `tmp_long/v3_part_${PART}.mp4`;
  }

  const encArgs = [
    '-y', '-v', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
  ];
  if (!isPart) {
    encArgs.push('-i', AUDIO_WAV, '-map', '0:v:0', '-map', '1:a:0');
  } else {
    encArgs.push('-an');
  }
  encArgs.push(
    '-c:v', 'libx264',
    '-preset', isPart ? 'veryfast' : 'medium',
    '-tune', 'animation',
    '-threads', '3',
    '-profile:v', 'high',
    '-level:v', '4.2',
    '-pix_fmt', 'yuv420p',
    '-crf', isPart ? '17' : '22',
  );
  if (!isPart) {
    encArgs.push('-maxrate', '360k', '-bufsize', '720k', '-g', '150', '-keyint_min', '60', '-bf', '3', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-movflags', '+faststart', '-shortest');
  } else {
    encArgs.push('-g', '150', '-bf', '3');
  }
  encArgs.push(targetOut);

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

  const count = fEnd - fStart;
  for (let frameIdx = fStart; frameIdx < fEnd; frameIdx++) {
    const t = frameIdx / FPS;
    composeFrame(ctx, ctxA, ctxB, bufA, bufB, bg, t);
    const outRaw = ctx.getImageData(0, 0, W, H).data;
    if (!encoder.stdin.write(Buffer.from(outRaw.buffer, outRaw.byteOffset, outRaw.byteLength))) {
      await waitDrain();
    }
    const done = frameIdx - fStart + 1;
    if (done % 600 === 0 || frameIdx + 1 === fEnd) {
      const el = ((Date.now() - tStart) / 1000).toFixed(1);
      const fps = (done / Math.max(0.1, Number(el))).toFixed(2);
      console.log(`[${isPart ? `Part ${PART}` : 'Full'}] ${done}/${count} (${((done / count) * 100).toFixed(0)}%) in ${el}s [${fps} fps]`);
    }
  }

  encoder.stdin.end();
  await new Promise((resolve, reject) => {
    encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
    encoder.on('error', reject);
  });

  const stat = fs.statSync(targetOut);
  console.log(`COMPLETE: ${targetOut} (${(stat.size / (1024 * 1024)).toFixed(2)} MB, ${count} frames in ${((Date.now() - tStart) / 1000).toFixed(1)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
