#!/usr/bin/env python3
"""
Editorial Tech Sound Design for "I'm Not a Robot — How CAPTCHA Tracks Your Mouse" (65.000s @ 48kHz stereo).
Synced to 30 FPS vertical motion graphics acts:
  - 0.00..8.15s:  Act 1 Checkbox click -> Watching how you got there
  - 8.15..28.20s: Act 2 Bot straight line vs Human curved wobble + off-center click
  - 28.20..43.55s: Act 3 Pre-click scan (Scroll, Cookies, Device) -> Hidden Trust Score
  - 43.55..58.35s: Act 4 Dark Mode Turn: Blurry Traffic Light 3x3 CAPTCHA -> VPN / Incognito / Too Perfect
  - 58.35..65.00s: Act 5 Warm Finale: Just messy enough to look human
"""
import array
import json
import math
import random
import wave

SR = 48000
VOICE_IN = "tmp_robot/voice_clean.wav"
OUT_WAV = "tmp_robot/audio_final.wav"
OUT_ENV = "tmp_robot/audio_envelope_30fps.json"
FPS = 30
TARGET_DUR = 65.0
TOTAL_FRAMES = int(round(TARGET_DUR * FPS))
random.seed(20261213)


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


def add_whip_whoosh(L, R, t0, dur=0.22, amp=0.062, pan=0.0, pitch_up=True):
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
        env = math.sin(u * math.pi) ** 1.4
        sweep = u if pitch_up else 1.0 - u
        c1 = 0.03 + 0.24 * (sweep ** 1.25)
        c2 = 0.01 + 0.07 * sweep
        noise = random.uniform(-1.0, 1.0)
        lp1 += c1 * (noise - lp1)
        lp2 += c2 * (lp1 - lp2)
        band = (lp1 - lp2) * 1.4
        air = math.sin(2 * math.pi * (210.0 + 430.0 * sweep) * t) * 0.14
        s = (band + air) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_ui_click(L, R, t0, bright=1.0, amp=0.075):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.042 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        e1 = math.exp(-u * 15.0) * min(1.0, u * 45.0)
        e2 = math.exp(-u * 28.0) * min(1.0, u * 55.0)
        body = math.sin(2 * math.pi * (175.0 - 65.0 * u) * t) * 0.60 * e1
        click = math.sin(2 * math.pi * (920.0 * bright) * t) * 0.34 * e2
        s = (body + click) * amp
        L[idx] += s
        R[idx] += s


def add_pop(L, R, t0, f0=360.0, f1=840.0, amp=0.056, pan=0.0):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.075 * SR)
    lg = amp * (1.0 - max(0.0, pan))
    rg = amp * (1.0 + min(0.0, pan))
    phase = 0.0
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        u = k / max(1, cnt - 1)
        env = math.exp(-u * 7.2) * min(1.0, u * 32.0)
        freq = f0 + (f1 - f0) * (1.0 - (1.0 - u) ** 2.4)
        phase += 2 * math.pi * freq / SR
        s = (math.sin(phase) * 0.78 + math.sin(phase * 2.0) * 0.22) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_low_drop(L, R, t0, dur=0.45, f0=98.0, f1=54.0, amp=0.092):
    i0 = max(0, int(t0 * SR))
    cnt = int(dur * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        env = math.sin(u * math.pi) ** 1.15 * math.exp(-u * 1.6)
        f = f0 + (f1 - f0) * u
        s = (math.sin(2 * math.pi * f * t) * 0.78 + math.sin(2 * math.pi * f * 2.0 * t) * 0.22) * env * amp
        L[idx] += s
        R[idx] += s


def add_chime_resolve(L, R, t0, notes=(523.25, 659.25, 783.99), amp=0.048):
    for idx_n, f1 in enumerate(notes):
        i0 = max(0, int((t0 + idx_n * 0.08) * SR))
        cnt = int(0.45 * SR)
        for k in range(cnt):
            idx = i0 + k
            if idx >= len(L):
                break
            t = k / SR
            env = math.exp(-t * 7.8) * min(1.0, t / 0.006)
            s = (
                math.sin(2 * math.pi * f1 * t) * 0.62
                + math.sin(2 * math.pi * (f1 * 2.0) * t) * 0.26
                + math.sin(2 * math.pi * (f1 * 3.0) * t) * 0.12
            ) * env * amp
            L[idx] += s * (0.95 if idx_n % 2 == 0 else 1.05)
            R[idx] += s * (1.05 if idx_n % 2 == 0 else 0.95)


def add_pluck_note(L, R, t0, freq, amp=0.017, dur=0.38):
    i0 = max(0, int(t0 * SR))
    cnt = int(dur * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        env = math.exp(-t * 7.5) * min(1.0, t / 0.006)
        s = (
            math.sin(2 * math.pi * freq * t) * 0.70
            + math.sin(2 * math.pi * freq * 2.0 * t) * 0.22 * math.exp(-t * 14.0)
            + math.sin(2 * math.pi * freq * 3.0 * t) * 0.08 * math.exp(-t * 22.0)
        ) * env * amp
        L[idx] += s
        R[idx] += s


def main():
    L, R, n = load_stereo_wav(VOICE_IN)
    dur_s = n / SR

    # Export clean 30fps audio envelope from pure voice before adding score/SFX
    env_arr = []
    onset_arr = []
    pace_arr = []
    prev_rms = 0.0
    spf = SR // FPS
    for f in range(TOTAL_FRAMES):
        i0 = min(n - 1, f * spf)
        i1 = min(n, i0 + spf)
        seg = L[i0:i1]
        rms = math.sqrt(sum(x * x for x in seg) / max(1, len(seg)))
        env = min(1.0, rms * 5.2)
        onset = max(0.0, min(1.0, (rms - prev_rms) * 14.0))
        prev_rms = rms * 0.75 + prev_rms * 0.25
        env_arr.append(round(env, 4))
        onset_arr.append(round(onset, 4))
        pace_arr.append(round(0.72 + env * 0.72, 4))
    with open(OUT_ENV, "w") as fp:
        json.dump({"fps": FPS, "totalFrames": TOTAL_FRAMES, "env": env_arr, "onset": onset_arr, "pace": pace_arr}, fp)

    hop = 480
    env_blocks = []
    for i in range(0, n, hop):
        seg = L[i:i + hop]
        env_blocks.append(math.sqrt(sum(x * x for x in seg) / max(1, len(seg))))

    # Subtle editorial synth-pluck chord bed (Cmaj9 -> Am9 -> Fmaj7 -> G6)
    chords = [
        (0.0, 15.5, (130.81, 196.00, 246.94)),
        (15.5, 28.2, (110.00, 164.81, 220.00)),
        (28.2, 43.55, (174.61, 220.00, 261.63)),
        (43.55, 58.35, (146.83, 196.00, 246.94)),
        (58.35, 65.5, (130.81, 196.00, 261.63)),
    ]

    beat = 60.0 / 108.0
    bt = 0.0
    beat_idx = 0
    while bt < dur_s - 0.18:
        if not ((43.35 <= bt < 44.60)):
            b_idx = min(len(env_blocks) - 1, int(bt * SR) // hop)
            duck = 1.0 - min(0.58, env_blocks[b_idx] * 4.3)
            cf = chords[-1][2]
            for c0, c1, freqs in chords:
                if c0 <= bt < c1:
                    cf = freqs
                    break
            add_pluck_note(L, R, bt, cf[beat_idx % 3], amp=0.018 * duck, dur=0.38)
            if beat_idx % 2 == 0:
                i0 = int(bt * SR)
                kcnt = int(0.10 * SR)
                for k in range(kcnt):
                    idx = i0 + k
                    if idx >= n:
                        break
                    kt = k / SR
                    kenv = math.exp(-kt * 28.0) * min(1.0, kt / 0.003)
                    kf = 76.0 - 34.0 * min(1.0, kt / 0.065)
                    ks = math.sin(2 * math.pi * kf * kt) * kenv * 0.028 * duck
                    L[idx] += ks
                    R[idx] += ks
        bt += beat
        beat_idx += 1

    # Soft harmonic air pad
    for i in range(n):
        t = i / SR
        b_idx = min(len(env_blocks) - 1, i // hop)
        duck = 1.0 - min(0.64, env_blocks[b_idx] * 4.6)
        cf = chords[-1][2]
        for c0, c1, freqs in chords:
            if c0 <= t < c1:
                cf = freqs
                break
        pad = 0.52 * math.sin(2 * math.pi * (cf[0] * 0.5) * t) + 0.30 * math.sin(2 * math.pi * (cf[1] * 0.5) * t)
        end_fade = 1.0 if t < dur_s - 0.65 else max(0.0, (dur_s - t) / 0.65)
        bed = pad * 0.0085 * duck * min(1.0, t / 0.40) * end_fade
        L[i] += bed
        R[i] += bed

    # Act 1 (0.00..8.15s)
    add_ui_click(L, R, 1.48, bright=1.15, amp=0.072)  # Initial checkbox click
    add_whip_whoosh(L, R, 5.75, dur=0.22, amp=0.060, pitch_up=True)

    # Act 2 (8.15..28.20s)
    add_whip_whoosh(L, R, 8.10, dur=0.22, amp=0.064, pitch_up=True)
    add_ui_click(L, R, 14.30, bright=1.40, amp=0.068)  # Bot exact-center click
    add_whip_whoosh(L, R, 15.68, dur=0.20, amp=0.058, pitch_up=True)
    add_ui_click(L, R, 22.15, bright=0.95, amp=0.065)  # Human off-center click
    add_chime_resolve(L, R, 24.40, notes=(523.25, 659.25), amp=0.044)

    # Act 3 (28.20..43.55s)
    add_whip_whoosh(L, R, 28.15, dur=0.22, amp=0.064, pitch_up=True)
    add_pop(L, R, 33.15, f0=360, f1=720, amp=0.055, pan=-0.12)  # Scroll
    add_pop(L, R, 35.40, f0=420, f1=840, amp=0.055, pan=0.0)    # Cookies
    add_pop(L, R, 37.35, f0=480, f1=940, amp=0.055, pan=0.12)   # Device
    add_chime_resolve(L, R, 41.10, notes=(440.0, 554.37, 659.25), amp=0.045)  # Trust score

    # Act 4 (43.55..58.35s)
    add_whip_whoosh(L, R, 43.48, dur=0.25, amp=0.072, pitch_up=False)
    add_low_drop(L, R, 43.65, dur=0.45, amp=0.095)
    add_ui_click(L, R, 46.15, bright=1.05, amp=0.055)
    add_ui_click(L, R, 46.65, bright=1.12, amp=0.055)
    add_ui_click(L, R, 47.15, bright=1.18, amp=0.055)
    add_pop(L, R, 51.75, f0=480, f1=300, amp=0.058)  # VPN
    add_pop(L, R, 53.30, f0=450, f1=280, amp=0.058)  # Incognito
    add_pop(L, R, 55.10, f0=520, f1=260, amp=0.060)  # Too perfect

    # Act 5 (58.35..65.00s)
    add_whip_whoosh(L, R, 58.30, dur=0.22, amp=0.064, pitch_up=True)
    add_ui_click(L, R, 62.10, bright=1.15, amp=0.068)
    add_chime_resolve(L, R, 62.35, notes=(523.25, 659.25, 783.99), amp=0.055)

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
