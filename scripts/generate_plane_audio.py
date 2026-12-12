#!/usr/bin/env python3
"""
Clean Editorial Motion-Graphics Sound Design for "Why Airplane Windows Are Round" (68.00s @ 48kHz stereo).
Synced to the 8 acts of render_plane_video.mjs:
  - 0.00..7.00s:  Square window reveal + mid-air corner flaw snap
  - 7.00..16.30s: 1950s jet era + flight path
  - 16.30..21.50s: Dark dramatic beat ("two of them suddenly tore open")
  - 21.50..32.60s: Giant water tank pressure cycles + 3,000+ flights
  - 32.60..39.30s: High altitude thin air + balloon pressure expansion
  - 39.30..50.10s: Sharp corner stress concentration + tiny cracks -> metal snap
  - 50.10..57.65s: Round window morph + smooth stress curve resolve
  - 57.65..68.00s: Tiny breather hole cross-section + safe flight finale
"""
import array
import math
import random
import wave

SR = 48000
VOICE_IN = "tmp_plane/voice_clean.wav"
OUT_WAV = "tmp_plane/audio_final.wav"
random.seed(20261212)


def load_stereo_wav(path):
    with wave.open(path, "rb") as w:
        n = w.getnframes()
        raw = array.array("h", w.readframes(n))
    L = [raw[i] / 32768.0 for i in range(0, len(raw), 2)]
    R = [raw[i + 1] / 32768.0 for i in range(0, len(raw), 2)]
    return L, R, n


def save_stereo_wav(path, L, R):
    n = len(L)
    out = array.array("h", [0] * (n * 2))
    for i in range(n):
        lv = max(-1.0, min(1.0, L[i]))
        rv = max(-1.0, min(1.0, R[i]))
        out[i * 2] = int(round(lv * 32767.0))
        out[i * 2 + 1] = int(round(rv * 32767.0))
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(out.tobytes())


def add_whip_whoosh(L, R, t0, dur=0.24, amp=0.068, pan=0.0, pitch_up=True):
    i0 = max(0, int(t0 * SR))
    cnt = int(dur * SR)
    lp1 = 0.0
    lp2 = 0.0
    lg = amp * (1.0 - max(0.0, pan))
    rg = amp * (1.0 + min(0.0, pan))
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        u = k / max(1, cnt - 1)
        t = k / SR
        env = math.sin(u * math.pi) ** 1.45
        sweep = u if pitch_up else 1.0 - u
        c1 = 0.025 + 0.22 * (sweep ** 1.3)
        c2 = 0.01 + 0.07 * sweep
        noise = random.uniform(-1.0, 1.0)
        lp1 += c1 * (noise - lp1)
        lp2 += c2 * (lp1 - lp2)
        band = (lp1 - lp2) * 1.45
        air_tone = math.sin(2 * math.pi * (190.0 + 380.0 * sweep) * t) * 0.14
        s = (band + air_tone) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_ui_tick(L, R, t0, freq=920.0, amp=0.048, pan=0.0):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.048 * SR)
    lg = amp * (1.0 - max(0.0, pan))
    rg = amp * (1.0 + min(0.0, pan))
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        env = math.exp(-u * 13.0) * min(1.0, u * 40.0)
        s = (math.sin(2 * math.pi * freq * t) * 0.72 + math.sin(2 * math.pi * (freq * 1.5) * t) * 0.28) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_pressure_pulse(L, R, t0, dur=0.52, f0=66.0, f1=92.0, amp=0.092):
    i0 = max(0, int(t0 * SR))
    cnt = int(dur * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        env = math.sin(u * math.pi) ** 1.1 * math.exp(-u * 1.2)
        f = f0 + (f1 - f0) * u
        s = (math.sin(2 * math.pi * f * t) * 0.8 + math.sin(2 * math.pi * (f * 2.0) * t) * 0.2) * env * amp
        L[idx] += s
        R[idx] += s


def add_metal_snap(L, R, t0, amp=0.14):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.28 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        snap_env = math.exp(-u * 24.0) * min(1.0, u * 80.0)
        ring_env = math.exp(-u * 7.5)
        crack = random.uniform(-1.0, 1.0) * 0.55 * snap_env
        thud = math.sin(2 * math.pi * (120.0 - 65.0 * u) * t) * 0.75 * snap_env
        ping = (math.sin(2 * math.pi * 1420.0 * t) * 0.24 + math.sin(2 * math.pi * 2380.0 * t) * 0.14) * ring_env
        s = (crack + thud + ping) * amp
        L[idx] += s * 0.96
        R[idx] += s * 1.04


def add_resolve_chime(L, R, t0, amp=0.062):
    for offset, f1, f2 in [(0.0, 523.25, 1046.50), (0.09, 659.25, 1318.51), (0.18, 783.99, 1567.98)]:
        i0 = max(0, int((t0 + offset) * SR))
        cnt = int(0.45 * SR)
        for k in range(cnt):
            idx = i0 + k
            if idx >= len(L):
                break
            t = k / SR
            env = math.exp(-t * 7.2) * min(1.0, t / 0.008)
            s = (math.sin(2 * math.pi * f1 * t) * 0.60 + math.sin(2 * math.pi * f2 * t) * 0.30) * env * amp
            L[idx] += s * (0.94 if offset == 0 else 1.05)
            R[idx] += s * (1.05 if offset == 0 else 0.94)


def add_pluck_note(L, R, t0, freq, amp=0.017, dur=0.42):
    i0 = max(0, int(t0 * SR))
    cnt = int(dur * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        env = math.exp(-t * 6.8) * min(1.0, t / 0.007)
        s = (
            math.sin(2 * math.pi * freq * t) * 0.70
            + math.sin(2 * math.pi * freq * 2.0 * t) * 0.22 * math.exp(-t * 14.0)
        ) * env * amp
        L[idx] += s
        R[idx] += s


def main():
    L, R, n = load_stereo_wav(VOICE_IN)
    dur_s = n / SR

    hop = 480
    env_blocks = []
    for i in range(0, n, hop):
        seg = L[i:i + hop]
        env_blocks.append(math.sqrt(sum(x * x for x in seg) / max(1, len(seg))))

    # Clean, cinematic Cmaj9 -> Am9 -> Fmaj7 -> G6 editorial pulse
    chords = [
        (0.0, 16.3, (130.81, 196.00, 246.94, 293.66)),
        (16.3, 21.5, (110.00, 164.81, 196.00, 246.94)),
        (21.5, 39.3, (174.61, 220.00, 261.63, 329.63)),
        (39.3, 50.1, (146.83, 220.00, 261.63, 329.63)),
        (50.1, 68.5, (130.81, 196.00, 261.63, 329.63)),
    ]

    beat = 60.0 / 104.0
    bt = 0.0
    beat_idx = 0
    while bt < dur_s - 0.15:
        # Pause beat briefly during the dark 1954 crash reveal & metal snap tension
        if not (18.4 <= bt < 21.4) and not (48.0 <= bt < 49.9):
            b_idx = min(len(env_blocks) - 1, int(bt * SR) // hop)
            duck = 1.0 - min(0.58, env_blocks[b_idx] * 4.5)
            cf = chords[-1][2]
            for c0, c1, freqs in chords:
                if c0 <= bt < c1:
                    cf = freqs
                    break
            note_f = cf[beat_idx % len(cf)]
            add_pluck_note(L, R, bt, note_f, amp=0.017 * duck, dur=0.44)
            if beat_idx % 2 == 0:
                i0 = int(bt * SR)
                kcnt = int(0.10 * SR)
                for k in range(kcnt):
                    idx = i0 + k
                    if idx >= n:
                        break
                    kt = k / SR
                    kenv = math.exp(-kt * 28.0) * min(1.0, kt / 0.003)
                    kf = 76.0 - 34.0 * min(1.0, kt / 0.06)
                    ks = math.sin(2 * math.pi * kf * kt) * kenv * 0.026 * duck
                    L[idx] += ks
                    R[idx] += ks
        bt += beat
        beat_idx += 1

    # Subtle ambient harmonic pad
    for i in range(n):
        t = i / SR
        b_idx = min(len(env_blocks) - 1, i // hop)
        duck = 1.0 - min(0.62, env_blocks[b_idx] * 4.5)
        cf = chords[-1][2]
        for c0, c1, freqs in chords:
            if c0 <= t < c1:
                cf = freqs
                break
        pad = 0.50 * math.sin(2 * math.pi * (cf[0] * 0.5) * t) + 0.28 * math.sin(2 * math.pi * (cf[1] * 0.5) * t)
        end_fade = 1.0 if t < dur_s - 0.8 else max(0.0, (dur_s - t) / 0.8)
        bed = pad * 0.009 * duck * min(1.0, t / 0.45) * end_fade
        L[i] += bed
        R[i] += bed

    # Choreographed Scene & Action SFX
    add_ui_tick(L, R, 1.45, freq=880, amp=0.044)
    add_metal_snap(L, R, 4.35, amp=0.115)  # "broke two jets apart"
    add_whip_whoosh(L, R, 6.95, dur=0.24, amp=0.066, pitch_up=True)
    add_ui_tick(L, R, 7.60, freq=960, amp=0.042)
    add_whip_whoosh(L, R, 11.40, dur=0.26, amp=0.055, pan=0.15, pitch_up=True)  # jet fly-by
    add_whip_whoosh(L, R, 16.25, dur=0.24, amp=0.072, pitch_up=False)  # dark drop
    add_metal_snap(L, R, 19.65, amp=0.110)  # "tore open in the sky"
    add_whip_whoosh(L, R, 21.45, dur=0.24, amp=0.068, pitch_up=True)  # sunlit water tank sweep
    add_pressure_pulse(L, R, 25.00, dur=0.55, f0=62, f1=94, amp=0.090)
    add_pressure_pulse(L, R, 26.20, dur=0.55, f0=92, f1=60, amp=0.085)
    add_ui_tick(L, R, 28.40, freq=1140, amp=0.048)  # "thousands of flights"
    add_whip_whoosh(L, R, 32.55, dur=0.22, amp=0.062, pitch_up=True)
    add_pressure_pulse(L, R, 36.70, dur=0.75, f0=68, f1=108, amp=0.092)  # cabin inflates
    add_whip_whoosh(L, R, 39.25, dur=0.22, amp=0.064, pitch_up=True)  # zoom onto square corner
    add_ui_tick(L, R, 42.10, freq=780, amp=0.048)
    add_ui_tick(L, R, 45.20, freq=1340, amp=0.044)  # micro cracks
    add_metal_snap(L, R, 48.75, amp=0.135)  # "until the metal snaps"
    add_whip_whoosh(L, R, 50.10, dur=0.22, amp=0.064, pitch_up=True)
    add_resolve_chime(L, R, 50.65, amp=0.060)  # "Making windows round fixed everything"
    add_whip_whoosh(L, R, 57.60, dur=0.20, amp=0.056, pitch_up=True)
    add_ui_tick(L, R, 58.65, freq=1220, amp=0.050)  # breather hole highlight
    add_whip_whoosh(L, R, 64.10, dur=0.20, amp=0.054, pitch_up=True)
    add_resolve_chime(L, R, 66.50, amp=0.055)  # finale

    raw_peak = max(max(abs(x) for x in L), max(abs(x) for x in R))
    ceil = 10 ** (-1.5 / 20.0)
    if raw_peak > ceil:
        scale = ceil / raw_peak
        for i in range(n):
            L[i] = math.tanh(L[i] * scale / ceil * 1.02) * ceil / math.tanh(1.02)
            R[i] = math.tanh(R[i] * scale / ceil * 1.02) * ceil / math.tanh(1.02)
    final_peak = max(max(abs(x) for x in L), max(abs(x) for x in R))
    save_stereo_wav(OUT_WAV, L, R)
    print(f"Saved {OUT_WAV}: {dur_s:.4f}s | raw peak={20*math.log10(max(1e-9,raw_peak)):.2f} dBFS | out={20*math.log10(max(1e-9,final_peak)):.2f} dBFS")


if __name__ == "__main__":
    main()
