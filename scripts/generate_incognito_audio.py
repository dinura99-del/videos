#!/usr/bin/env python3
"""
Editorial Sound Design for Incognito Mode & Browser Fingerprinting (45.67s @ 48kHz stereo).
Synced to Pure 2D Flat scenes:
  - A-Roll (0.00..2.45s): Clean full-screen Mia hook
  - Scene 1 (2.45..4.35s): Full-screen Incognito slash + Cookies toggle OFF + 99% live impact
  - A-Roll (4.35..7.85s): 99% accuracy progress badge + lock chime
  - Scene 2 (7.85..11.20s): Zero files disc impact + Local history wipe
  - Scene 3 (12.65..16.55s): 3 observer column arrivals (ISP, Workplace, Websites)
  - Scene 4 (18.60..28.28s): Browser load + 5 hardware signal pips + ID #F9-8421-A lock
  - A-Roll (28.28..30.35s): 0.70s silence drop on "Almost nobody on earth..."
  - Scene 5 (30.35..35.05s): 1 in 286,777 dot isolation + Cleared/Fresh tabs -> identical ID
  - Scene 6 (37.36..42.65s): Brave + Firefox pops + Emerald Strict Protection switch ON
  - Scene 7 (42.65..43.80s): Full-screen Cover Your Tracks gauge sweep + Mint resolve chime
  - A-Roll (43.80..45.67s): Clean full-screen Mia finale "on Cover Your Tracks."
"""
import array
import math
import random
import wave

SR = 48000
VOICE_IN = "tmp_incognito/voice_clean.wav"
OUT_WAV = "tmp_incognito/audio_final.wav"
random.seed(20261211)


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


def add_whip_whoosh(L, R, t0, dur=0.22, amp=0.075, pan=0.0, pitch_up=True):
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
        c1 = 0.03 + 0.26 * (sweep ** 1.3)
        c2 = 0.01 + 0.08 * sweep
        noise = random.uniform(-1.0, 1.0)
        lp1 += c1 * (noise - lp1)
        lp2 += c2 * (lp1 - lp2)
        band = (lp1 - lp2) * 1.45
        air_tone = math.sin(2 * math.pi * (220.0 + 460.0 * sweep) * t) * 0.14
        s = (band + air_tone) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_bubble_pop(L, R, t0, f0=360.0, f1=820.0, amp=0.068, pan=0.0):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.085 * SR)
    lg = amp * (1.0 - max(0.0, pan))
    rg = amp * (1.0 + min(0.0, pan))
    phase = 0.0
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        u = k / max(1, cnt - 1)
        env = math.exp(-u * 6.5) * min(1.0, u * 28.0)
        freq = f0 + (f1 - f0) * (1.0 - (1.0 - u) ** 2.4)
        phase += 2 * math.pi * freq / SR
        s = (math.sin(phase) * 0.78 + math.sin(phase * 2.0) * 0.22) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_haptic_tap(L, R, t0, bright=1.0, amp=0.078):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.042 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        env_body = math.exp(-u * 13.0) * min(1.0, u * 38.0)
        env_skin = math.exp(-u * 26.0) * min(1.0, u * 45.0)
        body = math.sin(2 * math.pi * (148.0 - 52.0 * u) * t) * 0.64 * env_body
        skin = math.sin(2 * math.pi * (680.0 * bright) * t) * 0.28 * env_skin
        s = (body + skin) * amp
        L[idx] += s
        R[idx] += s


def add_telemetry_pip(L, R, t0, freq=1080.0, amp=0.048):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.055 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        env = math.exp(-u * 11.0) * min(1.0, u * 36.0)
        s = (math.sin(2 * math.pi * freq * t) * 0.72 + math.sin(2 * math.pi * (freq * 1.5) * t) * 0.28) * env * amp
        L[idx] += s * 0.96
        R[idx] += s * 1.04


def add_sub_impact(L, R, t0, amp=0.135):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.34 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        env = math.exp(-t * 9.5) * min(1.0, t / 0.005)
        f = 92.0 - 48.0 * min(1.0, t / 0.16)
        air = math.sin(2 * math.pi * 500.0 * t) * math.exp(-t * 40.0) * 0.14
        s = (math.sin(2 * math.pi * f * t) + air) * env * amp
        L[idx] += s
        R[idx] += s


def add_sparkle_resolve(L, R, t0, amp=0.068):
    for offset, f1, f2 in [(0.0, 659.25, 1318.51), (0.085, 880.00, 1760.00)]:
        i0 = max(0, int((t0 + offset) * SR))
        cnt = int(0.38 * SR)
        for k in range(cnt):
            idx = i0 + k
            if idx >= len(L):
                break
            t = k / SR
            env = math.exp(-t * 8.2) * min(1.0, t / 0.006)
            s = (
                math.sin(2 * math.pi * f1 * t) * 0.56
                + math.sin(2 * math.pi * f2 * t) * 0.30
                + math.sin(2 * math.pi * (f2 * 1.5) * t) * 0.14
            ) * env * amp
            L[idx] += s * (0.94 if offset == 0 else 1.06)
            R[idx] += s * (1.06 if offset == 0 else 0.94)


def add_pluck_note(L, R, t0, freq, amp=0.022, dur=0.38):
    i0 = max(0, int(t0 * SR))
    cnt = int(dur * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        env = math.exp(-t * 7.5) * min(1.0, t / 0.006)
        s = (
            math.sin(2 * math.pi * freq * t) * 0.68
            + math.sin(2 * math.pi * freq * 2.0 * t) * 0.24 * math.exp(-t * 14.0)
            + math.sin(2 * math.pi * freq * 3.0 * t) * 0.08 * math.exp(-t * 22.0)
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

    chords = [
        (0.0, 12.6, (146.83, 220.00, 261.63)),
        (12.6, 28.2, (130.81, 196.00, 246.94)),
        (28.2, 37.3, (116.54, 174.61, 220.00)),
        (37.3, 46.5, (174.61, 220.00, 261.63)),
    ]

    beat = 60.0 / 112.0
    bt = 0.0
    beat_idx = 0
    while bt < dur_s - 0.12:
        # 0.70s dramatic silence drop on "Almost nobody on earth..." (28.85..29.60s)
        if not (28.80 <= bt < 29.68):
            b_idx = min(len(env_blocks) - 1, int(bt * SR) // hop)
            duck = 1.0 - min(0.55, env_blocks[b_idx] * 4.2)
            cf = chords[-1][2]
            for c0, c1, freqs in chords:
                if c0 <= bt < c1:
                    cf = freqs
                    break
            note_f = cf[beat_idx % 3]
            add_pluck_note(L, R, bt, note_f, amp=0.021 * duck, dur=0.40)
            if beat_idx % 2 == 0:
                i0 = int(bt * SR)
                kcnt = int(0.11 * SR)
                for k in range(kcnt):
                    idx = i0 + k
                    if idx >= n:
                        break
                    kt = k / SR
                    kenv = math.exp(-kt * 26.0) * min(1.0, kt / 0.003)
                    kf = 82.0 - 38.0 * min(1.0, kt / 0.07)
                    ks = math.sin(2 * math.pi * kf * kt) * kenv * 0.034 * duck
                    L[idx] += ks
                    R[idx] += ks
        bt += beat
        beat_idx += 1

    for i in range(n):
        t = i / SR
        if 28.80 <= t < 29.85:
            if t < 28.94:
                drop = max(0.0, 1.0 - (t - 28.80) / 0.14)
            elif t < 29.60:
                drop = 0.0
            else:
                drop = min(1.0, (t - 29.60) / 0.25)
        else:
            drop = 1.0
        b_idx = min(len(env_blocks) - 1, i // hop)
        duck = 1.0 - min(0.60, env_blocks[b_idx] * 4.5)
        cf = chords[-1][2]
        for c0, c1, freqs in chords:
            if c0 <= t < c1:
                cf = freqs
                break
        pad = 0.50 * math.sin(2 * math.pi * (cf[0] * 0.5) * t) + 0.30 * math.sin(2 * math.pi * (cf[1] * 0.5) * t)
        end_fade = 1.0 if t < dur_s - 0.6 else max(0.0, (dur_s - t) / 0.6)
        bed = pad * 0.011 * duck * drop * min(1.0, t / 0.45) * end_fade
        L[i] += bed
        R[i] += bed

    # 1) Full-screen Mia opener (0.00..2.45s) -> Scene 1 Full Cookies Blocked (2.45..4.35s)
    add_whip_whoosh(L, R, 0.12, dur=0.14, amp=0.052, pan=0.22, pitch_up=True)   # incognito icon pop
    add_whip_whoosh(L, R, 1.36, dur=0.16, amp=0.068, pan=0.0, pitch_up=True)    # "does not hide" slash
    add_haptic_tap(L, R, 1.44, bright=1.18, amp=0.068)
    add_whip_whoosh(L, R, 2.38, dur=0.20, amp=0.076, pan=0.0, pitch_up=True)    # slideUp into Scene 1
    add_sub_impact(L, R, 2.50, amp=0.115)
    add_haptic_tap(L, R, 2.82, bright=0.95, amp=0.084)
    add_bubble_pop(L, R, 2.88, f0=460, f1=340, amp=0.058)
    add_telemetry_pip(L, R, 3.25, freq=1080, amp=0.036)
    add_telemetry_pip(L, R, 3.55, freq=1320, amp=0.052)

    # 2) A-Roll (4.35..7.85s): Viewfinder + 99% Match Badge + Lock
    add_whip_whoosh(L, R, 4.30, dur=0.18, amp=0.066, pan=-0.15, pitch_up=False)
    add_telemetry_pip(L, R, 6.78, freq=1280, amp=0.056)
    add_haptic_tap(L, R, 6.82, bright=1.12, amp=0.064)

    # 3) Scene 2 (7.85..11.20s): Vertical Shutter Wipe -> Zero Files vs 99% Odometer + History Wipe
    add_whip_whoosh(L, R, 7.78, dur=0.24, amp=0.078, pan=0.0, pitch_up=True)
    add_sub_impact(L, R, 8.22, amp=0.128)
    add_bubble_pop(L, R, 8.30, f0=360, f1=860, amp=0.066)
    add_telemetry_pip(L, R, 8.70, freq=1160, amp=0.044)
    add_whip_whoosh(L, R, 9.68, dur=0.24, amp=0.068, pan=0.10, pitch_up=False)

    # 4) Return to Mia (11.20..12.65s) -> Scene 3 Radial Radar Observers (12.65..16.55s)
    add_whip_whoosh(L, R, 11.16, dur=0.18, amp=0.064, pan=-0.10, pitch_up=False)
    add_whip_whoosh(L, R, 12.56, dur=0.22, amp=0.074, pan=0.0, pitch_up=True)
    for pt, f0, f1, pan in [(12.93, 340, 740, -0.20), (14.13, 390, 820, 0.0), (15.03, 440, 920, 0.20)]:
        add_bubble_pop(L, R, pt, f0=f0, f1=f1, amp=0.068, pan=pan)
        add_haptic_tap(L, R, pt, bright=1.08, amp=0.058)
        add_telemetry_pip(L, R, pt + 0.04, freq=1040 + int(f0 * 0.6), amp=0.038)

    # 5) Return to Mia + Halo Ring (16.55..18.60s) -> Scene 4 Shutter Wipe + Fingerprint Cascade (18.60..28.28s)
    add_whip_whoosh(L, R, 16.50, dur=0.18, amp=0.064, pan=0.0, pitch_up=False)
    add_whip_whoosh(L, R, 18.52, dur=0.24, amp=0.078, pan=0.0, pitch_up=True)
    for idx, st in enumerate([21.35, 22.52, 23.12, 23.70, 24.82]):
        add_telemetry_pip(L, R, st, freq=960 + idx * 120, amp=0.054)
        add_haptic_tap(L, R, st, bright=0.95 + idx * 0.07, amp=0.058)
    for k in range(4):
        add_telemetry_pip(L, R, 25.68 + k * 0.065, freq=1120 + k * 90, amp=0.032)
    add_sub_impact(L, R, 25.96, amp=0.142)
    add_whip_whoosh(L, R, 25.94, dur=0.22, amp=0.074, pan=0.0, pitch_up=True)

    # 6) Dramatic A-Roll Drop (28.28..30.35s) -> Scene 5 Matrix Pull-Out & Horizontal Pan Tabs (30.35..35.05s)
    add_whip_whoosh(L, R, 28.24, dur=0.18, amp=0.066, pan=0.0, pitch_up=False)
    add_whip_whoosh(L, R, 30.28, dur=0.22, amp=0.074, pan=0.0, pitch_up=True)
    add_telemetry_pip(L, R, 30.88, freq=1340, amp=0.060)
    add_whip_whoosh(L, R, 32.24, dur=0.24, amp=0.070, pan=0.16, pitch_up=True)  # horizontal pan to twin tabs
    add_bubble_pop(L, R, 32.42, f0=380, f1=800, amp=0.064, pan=-0.14)
    add_bubble_pop(L, R, 33.42, f0=420, f1=860, amp=0.064, pan=0.14)
    add_sub_impact(L, R, 34.06, amp=0.128)

    # 7) A-Roll Ad Network Match (35.05..37.36s) -> Scene 6 Browsers & Mint Ripple (37.36..42.65s)
    add_whip_whoosh(L, R, 35.00, dur=0.18, amp=0.064, pan=-0.12, pitch_up=True)
    add_telemetry_pip(L, R, 35.62, freq=1380, amp=0.048)
    add_whip_whoosh(L, R, 37.32, dur=0.22, amp=0.076, pan=0.0, pitch_up=True)
    add_bubble_pop(L, R, 38.94, f0=400, f1=860, amp=0.068, pan=-0.15)
    add_bubble_pop(L, R, 39.54, f0=440, f1=920, amp=0.068, pan=0.15)
    add_haptic_tap(L, R, 40.58, bright=1.24, amp=0.086)
    add_sparkle_resolve(L, R, 41.02, amp=0.072)

    # 8) Scene 7 Full Cover Your Tracks Gauge (42.65..43.80s) -> Iris-Open Mia Finale (43.80..45.67s)
    add_whip_whoosh(L, R, 42.58, dur=0.20, amp=0.074, pan=0.0, pitch_up=True)
    add_sparkle_resolve(L, R, 43.42, amp=0.068)
    add_whip_whoosh(L, R, 43.76, dur=0.20, amp=0.068, pan=0.0, pitch_up=False)
    add_haptic_tap(L, R, 44.10, bright=1.18, amp=0.056)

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
