#!/usr/bin/env node
/**
 * Master Voice Assembly + Dynamic Documentary Score & SFX (Node.js V8 Float32Array)
 * "Why Your To-Do List Keeps Growing" — 465.000s @ 48kHz stereo
 * Outputs:
 *   - tmp_long/voice_clean.wav
 *   - tmp_long/scene_timings.json
 *   - tmp_long/audio_final.wav
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SR = 48000;
const TARGET_DUR = 465.0;
const TARGET_SAMPLES = Math.round(TARGET_DUR * SR);
const OUT_DIR = 'tmp_long';
const VOICE_WAV = path.join(OUT_DIR, 'voice_clean.wav');
const FINAL_WAV = path.join(OUT_DIR, 'audio_final.wav');
const TIMINGS_JSON = path.join(OUT_DIR, 'scene_timings.json');

// Seeded PRNG
let seed = 20261213;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

function readWavStereo(filePath) {
  const buf = fs.readFileSync(filePath);
  // Find 'data' chunk robustly
  let offset = 12;
  while (offset + 8 < buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const sz = buf.readUInt32LE(offset + 4);
    if (id === 'data') {
      const dataStart = offset + 8;
      const nFrames = Math.floor(sz / 4);
      const L = new Float32Array(nFrames);
      const R = new Float32Array(nFrames);
      for (let i = 0; i < nFrames; i++) {
        L[i] = buf.readInt16LE(dataStart + i * 4) / 32768.0;
        R[i] = buf.readInt16LE(dataStart + i * 4 + 2) / 32768.0;
      }
      return { L, R, nFrames };
    }
    offset += 8 + sz + (sz & 1);
  }
  throw new Error(`No data chunk in ${filePath}`);
}

function writeWavStereo(filePath, L, R) {
  const n = L.length;
  const dataBytes = n * 4;
  const buf = Buffer.allocUnsafe(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < n; i++) {
    const lv = Math.max(-1, Math.min(1, L[i]));
    const rv = Math.max(-1, Math.min(1, R[i]));
    buf.writeInt16LE(Math.round(lv * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(rv * 32767), 44 + i * 4 + 2);
  }
  fs.writeFileSync(filePath, buf);
}

function assembleVoice() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const mp3s = fs
    .readdirSync('public/assets/aistudio')
    .filter((f) => f.startsWith('Scene_') && f.endsWith('.mp3'))
    .sort()
    .map((f) => path.join('public/assets/aistudio', f));

  if (mp3s.length !== 11) {
    throw new Error(`Expected 11 scenes, got ${mp3s.length}`);
  }

  const gapsAfter = {
    1: 0.38,
    2: 0.34,
    3: 0.38,
    4: 0.34,
    5: 0.36,
    6: 0.34,
    7: 0.38,
    8: 0.48,
    9: 0.48,
    10: 0.45,
    11: 0.0,
  };

  const L = new Float32Array(TARGET_SAMPLES);
  const R = new Float32Array(TARGET_SAMPLES);
  const timings = [];
  let cursorSamp = 0;

  for (let i = 0; i < mp3s.length; i++) {
    const sc = i + 1;
    const mp3 = mp3s[i];
    const wavPath = path.join(OUT_DIR, `scene_${String(sc).padStart(2, '0')}.wav`);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        mp3,
        '-af',
        'highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=9',
        '-ar',
        String(SR),
        '-ac',
        '2',
        wavPath,
        '-loglevel',
        'error',
      ],
      { stdio: 'inherit' }
    );

    const { L: sL, R: sR, nFrames } = readWavStereo(wavPath);
    const fade = Math.min(Math.floor(0.012 * SR), Math.floor(nFrames / 2));
    for (let k = 0; k < fade; k++) {
      const g = k / fade;
      sL[k] *= g;
      sR[k] *= g;
      sL[nFrames - 1 - k] *= g;
      sR[nFrames - 1 - k] *= g;
    }

    if (cursorSamp + nFrames > TARGET_SAMPLES) {
      throw new Error(`Voice overflow at scene ${sc}`);
    }
    L.set(sL, cursorSamp);
    R.set(sR, cursorSamp);

    const start = cursorSamp / SR;
    const end = (cursorSamp + nFrames) / SR;
    const gap = gapsAfter[sc];
    cursorSamp += nFrames + Math.round(gap * SR);

    timings.push({
      scene: sc,
      name: path.basename(mp3),
      start: Number(start.toFixed(4)),
      end: Number(end.toFixed(4)),
      dur: Number((nFrames / SR).toFixed(4)),
      slotEnd: Number((end + gap).toFixed(4)),
    });
  }

  timings[timings.length - 1].slotEnd = TARGET_DUR;
  writeWavStereo(VOICE_WAV, L, R);
  fs.writeFileSync(TIMINGS_JSON, JSON.stringify({ totalDur: TARGET_DUR, scenes: timings }, null, 2));

  console.log('Assembled voice_clean.wav:');
  for (const t of timings) {
    console.log(
      `  S${String(t.scene).padStart(2, '0')}: ${t.start.toFixed(3)}s -> ${t.end.toFixed(3)}s (slot -> ${t.slotEnd.toFixed(3)}s) | ${t.name}`
    );
  }
  return { L, R, timings };
}

function addWhoosh(L, R, t0, dur = 0.24, amp = 0.055, pan = 0.0, pitchUp = true) {
  const i0 = Math.max(0, Math.floor(t0 * SR));
  const cnt = Math.floor(dur * SR);
  let lp1 = 0;
  let lp2 = 0;
  const lg = amp * (1 - Math.max(0, pan));
  const rg = amp * (1 + Math.min(0, pan));
  for (let k = 0; k < cnt; k++) {
    const idx = i0 + k;
    if (idx >= L.length) break;
    const u = k / Math.max(1, cnt - 1);
    const t = k / SR;
    const env = Math.pow(Math.sin(u * Math.PI), 1.4);
    const sweep = pitchUp ? u : 1 - u;
    const c1 = 0.03 + 0.22 * Math.pow(sweep, 1.25);
    const c2 = 0.01 + 0.07 * sweep;
    const noise = rand() * 2 - 1;
    lp1 += c1 * (noise - lp1);
    lp2 += c2 * (lp1 - lp2);
    const band = (lp1 - lp2) * 1.35;
    const air = Math.sin(2 * Math.PI * (190 + 380 * sweep) * t) * 0.12;
    const s = (band + air) * env;
    L[idx] += s * lg;
    R[idx] += s * rg;
  }
}

function addUiTick(L, R, t0, bright = 1.0, amp = 0.058) {
  const i0 = Math.max(0, Math.floor(t0 * SR));
  const cnt = Math.floor(0.042 * SR);
  for (let k = 0; k < cnt; k++) {
    const idx = i0 + k;
    if (idx >= L.length) break;
    const t = k / SR;
    const u = k / Math.max(1, cnt - 1);
    const e1 = Math.exp(-u * 14) * Math.min(1, u * 40);
    const e2 = Math.exp(-u * 26) * Math.min(1, u * 48);
    const body = Math.sin(2 * Math.PI * (165 - 48 * u) * t) * 0.58 * e1;
    const click = Math.sin(2 * Math.PI * (820 * bright) * t) * 0.34 * e2;
    const s = (body + click) * amp;
    L[idx] += s;
    R[idx] += s;
  }
}

function addPop(L, R, t0, f0 = 360, f1 = 840, amp = 0.05, pan = 0.0) {
  const i0 = Math.max(0, Math.floor(t0 * SR));
  const cnt = Math.floor(0.08 * SR);
  const lg = amp * (1 - Math.max(0, pan));
  const rg = amp * (1 + Math.min(0, pan));
  let phase = 0;
  for (let k = 0; k < cnt; k++) {
    const idx = i0 + k;
    if (idx >= L.length) break;
    const u = k / Math.max(1, cnt - 1);
    const env = Math.exp(-u * 6.8) * Math.min(1, u * 30);
    const freq = f0 + (f1 - f0) * (1 - Math.pow(1 - u, 2.4));
    phase += (2 * Math.PI * freq) / SR;
    const s = (Math.sin(phase) * 0.78 + Math.sin(phase * 2) * 0.22) * env;
    L[idx] += s * lg;
    R[idx] += s * rg;
  }
}

function addLowDrop(L, R, t0, dur = 0.5, f0 = 96, f1 = 50, amp = 0.085) {
  const i0 = Math.max(0, Math.floor(t0 * SR));
  const cnt = Math.floor(dur * SR);
  for (let k = 0; k < cnt; k++) {
    const idx = i0 + k;
    if (idx >= L.length) break;
    const t = k / SR;
    const u = k / Math.max(1, cnt - 1);
    const env = Math.pow(Math.sin(u * Math.PI), 1.15) * Math.exp(-u * 1.6);
    const f = f0 + (f1 - f0) * u;
    const s = (Math.sin(2 * Math.PI * f * t) * 0.78 + Math.sin(2 * Math.PI * f * 2 * t) * 0.22) * env * amp;
    L[idx] += s;
    R[idx] += s;
  }
}

function addChime(L, R, t0, notes = [523.25, 659.25, 783.99], amp = 0.042) {
  for (let nIdx = 0; nIdx < notes.length; nIdx++) {
    const f1 = notes[nIdx];
    const i0 = Math.max(0, Math.floor((t0 + nIdx * 0.085) * SR));
    const cnt = Math.floor(0.55 * SR);
    for (let k = 0; k < cnt; k++) {
      const idx = i0 + k;
      if (idx >= L.length) break;
      const t = k / SR;
      const env = Math.exp(-t * 6.8) * Math.min(1, t / 0.008);
      const s =
        (Math.sin(2 * Math.PI * f1 * t) * 0.65 +
          Math.sin(2 * Math.PI * f1 * 2 * t) * 0.25 +
          Math.sin(2 * Math.PI * f1 * 3 * t) * 0.1) *
        env *
        amp;
      L[idx] += s * (nIdx % 2 === 0 ? 0.94 : 1.06);
      R[idx] += s * (nIdx % 2 === 0 ? 1.06 : 0.94);
    }
  }
}

function addPluck(L, R, t0, freq, amp = 0.014, dur = 0.4, pan = 0.0) {
  const i0 = Math.max(0, Math.floor(t0 * SR));
  const cnt = Math.floor(dur * SR);
  const lg = amp * (1 - Math.max(0, pan));
  const rg = amp * (1 + Math.min(0, pan));
  for (let k = 0; k < cnt; k++) {
    const idx = i0 + k;
    if (idx >= L.length) break;
    const t = k / SR;
    const env = Math.exp(-t * 7.2) * Math.min(1, t / 0.008);
    const s =
      (Math.sin(2 * Math.PI * freq * t) * 0.72 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.2 * Math.exp(-t * 14) +
        Math.sin(2 * Math.PI * freq * 3 * t) * 0.08 * Math.exp(-t * 22)) *
      env;
    L[idx] += s * lg;
    R[idx] += s * rg;
  }
}

function main() {
  const tStart = Date.now();
  const { L, R, timings } = assembleVoice();
  const n = L.length;
  const durS = n / SR;

  const hop = 480;
  const nBlocks = Math.ceil(n / hop);
  const envBlocks = new Float32Array(nBlocks);
  for (let b = 0; b < nBlocks; b++) {
    const i0 = b * hop;
    const i1 = Math.min(n, i0 + hop);
    let sumSq = 0;
    for (let i = i0; i < i1; i++) sumSq += L[i] * L[i];
    envBlocks[b] = Math.sqrt(sumSq / Math.max(1, i1 - i0));
  }

  const S = Object.fromEntries(timings.map((t) => [t.scene, t]));

  const acts = [
    {
      a0: S[1].start,
      a1: S[1].slotEnd,
      bpm: 112,
      chords: [
        [174.61, 220.0, 261.63, 329.63],
        [146.83, 220.0, 261.63, 329.63],
        [116.54, 174.61, 220.0, 293.66],
        [130.81, 196.0, 220.0, 261.63],
      ],
      ampBase: 0.015,
      hasKick: true,
    },
    {
      a0: S[2].start,
      a1: S[3].slotEnd,
      bpm: 96,
      chords: [
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [130.81, 196.0, 246.94, 293.66],
        [196.0, 246.94, 293.66, 329.63],
      ],
      ampBase: 0.012,
      hasKick: true,
    },
    {
      a0: S[4].start,
      a1: S[5].slotEnd,
      bpm: 100,
      chords: [
        [146.83, 220.0, 261.63, 329.63],
        [116.54, 174.61, 220.0, 293.66],
        [196.0, 233.08, 293.66, 349.23],
        [220.0, 293.66, 329.63, 392.0],
      ],
      ampBase: 0.012,
      hasKick: true,
    },
    {
      a0: S[6].start,
      a1: S[7].slotEnd,
      bpm: 108,
      chords: [
        [164.81, 246.94, 293.66, 369.99],
        [130.81, 196.0, 246.94, 293.66],
        [196.0, 246.94, 293.66, 369.99],
        [146.83, 220.0, 293.66, 369.99],
      ],
      ampBase: 0.013,
      hasKick: true,
    },
    {
      a0: S[8].start,
      a1: S[8].slotEnd,
      bpm: 104,
      chords: [
        [130.81, 196.0, 233.08, 293.66],
        [103.83, 155.56, 196.0, 261.63],
        [174.61, 207.65, 261.63, 311.13],
        [196.0, 246.94, 293.66, 349.23],
      ],
      ampBase: 0.012,
      hasKick: true,
    },
    {
      a0: S[9].start,
      a1: S[9].slotEnd,
      bpm: 86,
      chords: [
        [174.61, 220.0, 261.63, 329.63],
        [164.81, 196.0, 261.63, 329.63],
        [146.83, 220.0, 261.63, 329.63],
        [116.54, 174.61, 220.0, 293.66],
      ],
      ampBase: 0.011,
      hasKick: false,
    },
    {
      a0: S[10].start,
      a1: TARGET_DUR,
      bpm: 92,
      chords: [
        [196.0, 246.94, 293.66, 369.99],
        [185.0, 220.0, 293.66, 369.99],
        [164.81, 246.94, 293.66, 392.0],
        [130.81, 196.0, 246.94, 293.66],
      ],
      ampBase: 0.012,
      hasKick: false,
    },
  ];

  for (const act of acts) {
    const beat = 60.0 / act.bpm;
    let bt = act.a0 + 0.05;
    let bCnt = 0;
    while (bt < act.a1 - 0.15) {
      const inDrop = (bt >= 9.0 && bt <= 11.4) || (bt >= S[9].start + 42.5 && bt <= S[9].start + 45.2);
      if (!inDrop) {
        const bIdx = Math.min(nBlocks - 1, Math.floor((bt * SR) / hop));
        const duck = 1 - Math.min(0.58, envBlocks[bIdx] * 4.2);
        const cf = act.chords[Math.floor(bCnt / 4) % act.chords.length];
        const note = cf[bCnt % cf.length];
        addPluck(L, R, bt, note, act.ampBase * duck, 0.42, bCnt % 2 === 0 ? -0.18 : 0.18);
        if (act.hasKick && bCnt % 2 === 0) {
          const i0 = Math.floor(bt * SR);
          const kcnt = Math.floor(0.1 * SR);
          for (let k = 0; k < kcnt; k++) {
            const idx = i0 + k;
            if (idx >= n) break;
            const kt = k / SR;
            const kenv = Math.exp(-kt * 28) * Math.min(1, kt / 0.003);
            const kf = 72 - 30 * Math.min(1, kt / 0.07);
            const ks = Math.sin(2 * Math.PI * kf * kt) * kenv * 0.02 * duck;
            L[idx] += ks;
            R[idx] += ks;
          }
        }
      }
      bt += beat;
      bCnt++;
    }
  }

  // Smooth warm ambient pad per act (tight loop in V8 takes <0.5s)
  let actIdx = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    while (actIdx < acts.length - 1 && t >= acts[actIdx].a1) actIdx++;
    const act = acts[actIdx];
    const barIdx = Math.floor((t - act.a0) / ((4 * 60) / act.bpm)) % act.chords.length;
    const cf = act.chords[Math.max(0, barIdx)];
    const bIdx = Math.min(nBlocks - 1, Math.floor(i / hop));
    const duck = 1 - Math.min(0.62, envBlocks[bIdx] * 4.5);
    const pad =
      0.55 * Math.sin(2 * Math.PI * (cf[0] * 0.5) * t) + 0.3 * Math.sin(2 * Math.PI * (cf[1] * 0.5) * t);
    const endFade = t < durS - 1.2 ? 1.0 : Math.max(0, (durS - t) / 1.2);
    const bed = pad * 0.0085 * duck * Math.min(1, t / 0.5) * endFade;
    L[i] += bed;
    R[i] += bed;
  }

  // Narrative SFX cues
  addUiTick(L, R, 0.15, 1.0, 0.055);
  addPop(L, R, 1.45, 360, 780, 0.05);
  for (let k = 0; k < 6; k++) addUiTick(L, R, 6.2 + k * 0.36, 0.95 + k * 0.05, 0.045);
  addLowDrop(L, R, 9.35, 0.55, 96, 50, 0.095);
  addPop(L, R, 19.8, 380, 720, 0.048, -0.2);
  addPop(L, R, 20.3, 440, 860, 0.048, 0.0);
  addPop(L, R, 20.8, 520, 980, 0.048, 0.2);
  addChime(L, R, 28.5, [523.25, 659.25], 0.036);

  for (let sc = 2; sc <= 11; sc++) {
    addWhoosh(L, R, S[sc].start - 0.16, 0.24, 0.052, 0.0, sc % 2 === 0);
  }

  addUiTick(L, R, S[3].start + 12.6, 1.15, 0.055);
  addPop(L, R, S[3].start + 34.5, 380, 880, 0.052);
  addLowDrop(L, R, S[4].start + 7.2, 0.5, 94, 52, 0.088);
  addChime(L, R, S[4].start + 38.6, [493.88, 659.25, 739.99], 0.04);
  addUiTick(L, R, S[6].start + 25.0, 1.2, 0.052);
  addLowDrop(L, R, S[6].start + 43.2, 0.52, 98, 52, 0.09);
  addPop(L, R, S[7].start + 34.5, 420, 760, 0.05, -0.15);
  addLowDrop(L, R, S[7].start + 38.8, 0.44, 92, 54, 0.075);
  addLowDrop(L, R, S[8].start + 18.4, 0.45, 96, 50, 0.08);
  for (let k = 0; k < 3; k++) addPop(L, R, S[8].start + 24.0 + k * 1.4, 780, 1180, 0.036, (k - 1) * 0.25);
  addLowDrop(L, R, S[9].start + 29.0, 0.52, 90, 50, 0.082);
  addChime(L, R, S[9].start + 44.8, [440.0, 554.37, 659.25], 0.045);
  for (const offset of [3.8, 22.8, 34.2, 47.0]) addUiTick(L, R, S[10].start + offset, 1.15, 0.052);
  addChime(L, R, S[10].start + 54.0, [523.25, 659.25, 783.99], 0.042);
  addChime(L, R, S[11].start + 18.2, [392.0, 493.88, 587.33, 783.99], 0.046);

  // Peak ceiling -1.5 dBFS soft limiter
  let rawPeak = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(L[i]);
    const b = Math.abs(R[i]);
    if (a > rawPeak) rawPeak = a;
    if (b > rawPeak) rawPeak = b;
  }
  const ceil = Math.pow(10, -1.5 / 20);
  if (rawPeak > ceil) {
    const scale = ceil / rawPeak;
    const normT = ceil / Math.tanh(1.02);
    for (let i = 0; i < n; i++) {
      L[i] = Math.tanh((L[i] * scale) / ceil * 1.02) * normT;
      R[i] = Math.tanh((R[i] * scale) / ceil * 1.02) * normT;
    }
  }

  let finalPeak = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(L[i]);
    const b = Math.abs(R[i]);
    if (a > finalPeak) finalPeak = a;
    if (b > finalPeak) finalPeak = b;
  }
  writeWavStereo(FINAL_WAV, L, R);
  const elapsed = ((Date.now() - tStart) / 1000).toFixed(2);
  console.log(
    `Saved ${FINAL_WAV} in ${elapsed}s | ${durS.toFixed(3)}s | rawPeak=${(20 * Math.log10(Math.max(1e-9, rawPeak))).toFixed(2)} dBFS | out=${(20 * Math.log10(Math.max(1e-9, finalPeak))).toFixed(2)} dBFS`
  );
}

main();
