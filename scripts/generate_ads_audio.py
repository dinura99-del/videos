#!/usr/bin/env python3
"""
Editorial Tech Sound Design for "Why Your Phone Shows Ads Without Listening" (83.000s @ 48kHz stereo).
Synced to flat 2D motion graphics acts:
  - 0.00..6.55s: Act 1 Mic Slash -> Way Creepier
  - 6.55..19.15s: Act 2 Sneaker Talk -> Never Searched -> 1 Hr Later Feed Ad -> Blame Mic
  - 19.15..27.80s: Act 3 Battery & Data 24/7 Burn -> Caught in 24h
  - 27.80..34.50s: Act 4 No Mic Needed -> 3 Invisible Tricks
  - 34.50..50.15s: Act 5 Trick #1 Proximity Wi-Fi Link (Dark Tech Beat)
  - 50.15..63.80s: Act 6 Trick #2 Scroll Tracking (Millisecond Thumb Slowdown)
  - 63.80..74.40s: Act 7 Trick #3 Your Own Brain (Last Week Ignored -> Today Noticed)
  - 74.40..83.00s: Act 8 Finale — Predicting You Better Than Yourself
"""
import array
import math
import random
import wave

SR = 48000
VOICE_IN = "tmp_ads/voice_clean.wav"
OUT_WAV = "tmp_ads/audio_final.wav"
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


def add_whip_whoosh(L, R, t0, dur=0.22, amp=0.068, pan=0.0, pitch_up=True):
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


def add_ui_tap(L, R, t0, bright=1.0, amp=0.070):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.045 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        e1 = math.exp(-u * 14.0) * min(1.0, u * 40.0)
        e2 = math.exp(-u * 26.0) * min(1.0, u * 48.0)
        body = math.sin(2 * math.pi * (155.0 - 50.0 * u) * t) * 0.62 * e1
        click = math.sin(2 * math.pi * (780.0 * bright) * t) * 0.30 * e2
        s = (body + click) * amp
        L[idx] += s
        R[idx] += s


def add_pop(L, R, t0, f0=380.0, f1=880.0, amp=0.060, pan=0.0):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.08 * SR)
    lg = amp * (1.0 - max(0.0, pan))
    rg = amp * (1.0 + min(0.0, pan))
    phase = 0.0
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        u = k / max(1, cnt - 1)
        env = math.exp(-u * 6.8) * min(1.0, u * 30.0)
        freq = f0 + (f1 - f0) * (1.0 - (1.0 - u) ** 2.4)
        phase += 2 * math.pi * freq / SR
        s = (math.sin(phase) * 0.78 + math.sin(phase * 2.0) * 0.22) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_low_drop(L, R, t0, dur=0.48, f0=100.0, f1=54.0, amp=0.10):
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


def add_ping_sonar(L, R, t0, freq=1040.0, amp=0.052):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.28 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        env = math.exp(-t * 10.5) * min(1.0, t / 0.005)
        s = (math.sin(2 * math.pi * freq * t) * 0.72 + math.sin(2 * math.pi * freq * 1.5 * t) * 0.28) * env * amp
        L[idx] += s * 0.96
        R[idx] += s * 1.04


def add_chime_resolve(L, R, t0, notes=(493.88, 659.25, 739.99), amp=0.050):
    for idx_n, f1 in enumerate(notes):
        i0 = max(0, int((t0 + idx_n * 0.085) * SR))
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


def add_pluck_note(L, R, t0, freq, amp=0.018, dur=0.38):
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

    hop = 480
    env_blocks = []
    for i in range(0, n, hop):
        seg = L[i:i + hop]
        env_blocks.append(math.sqrt(sum(x * x for x in seg) / max(1, len(seg))))

    # Editorial tech chord progression: Em9 -> Cmaj9 -> Gmaj7 -> D6
    chords = [
        (0.0, 19.15, (164.81, 246.94, 293.66)),
        (19.15, 34.50, (130.81, 196.00, 246.94)),
        (34.50, 50.15, (196.00, 246.94, 293.66)),
        (50.15, 63.80, (146.83, 220.00, 293.66)),
        (63.80, 83.50, (164.81, 246.94, 293.66)),
    ]

    beat = 60.0 / 110.0
    bt = 0.0
    beat_idx = 0
    while bt < dur_s - 0.18:
        # Tension drop before "way creepier" (3.5..6.0s) and final question (79.8..82.5s)
        if not ((3.60 <= bt < 6.10) or (79.80 <= bt < 82.60)):
            b_idx = min(len(env_blocks) - 1, int(bt * SR) // hop)
            duck = 1.0 - min(0.56, env_blocks[b_idx] * 4.2)
            cf = chords[-1][2]
            for c0, c1, freqs in chords:
                if c0 <= bt < c1:
                    cf = freqs
                    break
            note_f = cf[beat_idx % 3]
            add_pluck_note(L, R, bt, note_f, amp=0.018 * duck, dur=0.38)
            if beat_idx % 2 == 0:
                i0 = int(bt * SR)
                kcnt = int(0.11 * SR)
                for k in range(kcnt):
                    idx = i0 + k
                    if idx >= n:
                        break
                    kt = k / SR
                    kenv = math.exp(-kt * 26.0) * min(1.0, kt / 0.003)
                    kf = 76.0 - 34.0 * min(1.0, kt / 0.07)
                    ks = math.sin(2 * math.pi * kf * kt) * kenv * 0.028 * duck
                    L[idx] += ks
                    R[idx] += ks
        bt += beat
        beat_idx += 1

    # Soft harmonic air pad
    for i in range(n):
        t = i / SR
        b_idx = min(len(env_blocks) - 1, i // hop)
        duck = 1.0 - min(0.62, env_blocks[b_idx] * 4.5)
        cf = chords[-1][2]
        for c0, c1, freqs in chords:
            if c0 <= t < c1:
                cf = freqs
                break
        pad = 0.52 * math.sin(2 * math.pi * (cf[0] * 0.5) * t) + 0.30 * math.sin(2 * math.pi * (cf[1] * 0.5) * t)
        end_fade = 1.0 if t < dur_s - 0.65 else max(0.0, (dur_s - t) / 0.65)
        bed = pad * 0.009 * duck * min(1.0, t / 0.45) * end_fade
        L[i] += bed
        R[i] += bed

    # Act 1 (0.00..6.55s): Mic slash -> Way creepier
    add_ui_tap(L, R, 1.45, bright=0.95, amp=0.068)
    add_low_drop(L, R, 4.95, dur=0.52, f0=98.0, f1=54.0, amp=0.105)

    # Act 2 (6.55..19.15s): Shoe mention -> Never searched -> 1 hr later feed pop
    add_whip_whoosh(L, R, 6.48, dur=0.22, amp=0.066, pitch_up=True)
    add_pop(L, R, 8.80, f0=380, f1=840, amp=0.056)
    add_ui_tap(L, R, 10.65, bright=1.10, amp=0.064)
    add_pop(L, R, 14.35, f0=420, f1=980, amp=0.068)
    add_ui_tap(L, R, 17.40, bright=0.90, amp=0.064)

    # Act 3 (19.15..27.80s): Battery & data drain -> Caught in 24h
    add_whip_whoosh(L, R, 19.08, dur=0.22, amp=0.068, pitch_up=False)
    add_low_drop(L, R, 22.30, dur=0.55, f0=102.0, f1=52.0, amp=0.10)
    add_ping_sonar(L, R, 26.20, freq=1120, amp=0.052)

    # Act 4 (27.80..34.50s): No mic needed -> 3 invisible tricks
    add_whip_whoosh(L, R, 27.74, dur=0.22, amp=0.066, pitch_up=True)
    add_pop(L, R, 32.15, f0=360, f1=720, amp=0.052, pan=-0.2)
    add_pop(L, R, 32.45, f0=440, f1=860, amp=0.052, pan=0.0)
    add_pop(L, R, 32.75, f0=520, f1=980, amp=0.052, pan=0.2)

    # Act 5 (34.50..50.15s): Trick #1 Proximity Wi-Fi Link
    add_whip_whoosh(L, R, 34.44, dur=0.24, amp=0.072, pitch_up=True)
    add_ping_sonar(L, R, 39.20, freq=980, amp=0.048)
    add_ui_tap(L, R, 42.10, bright=1.20, amp=0.070)
    add_pop(L, R, 48.20, f0=460, f1=1020, amp=0.065, pan=0.15)

    # Act 6 (50.15..63.80s): Trick #2 Scroll Tracking
    add_whip_whoosh(L, R, 50.08, dur=0.22, amp=0.068, pitch_up=True)
    add_ui_tap(L, R, 54.40, bright=1.30, amp=0.072)  # thumb slowdown millisecond freeze
    add_ping_sonar(L, R, 55.10, freq=1240, amp=0.048)
    add_chime_resolve(L, R, 61.50, notes=(493.88, 659.25), amp=0.045)

    # Act 7 (63.80..74.40s): Trick #3 Your Own Brain
    add_whip_whoosh(L, R, 63.74, dur=0.22, amp=0.068, pitch_up=True)
    add_pop(L, R, 71.10, f0=400, f1=920, amp=0.062)

    # Act 8 (74.40..83.00s): Finale
    add_whip_whoosh(L, R, 74.34, dur=0.22, amp=0.066, pitch_up=True)
    add_low_drop(L, R, 80.10, dur=0.52, f0=94.0, f1=54.0, amp=0.095)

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
