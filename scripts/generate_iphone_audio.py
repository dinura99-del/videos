#!/usr/bin/env python3
"""
Pro After-Effects Sound Design (v5 — Brand-New Kinetic Redesign, 49.33s @ 48kHz stereo).
Synced to:
  - Living timeline ribbon & liquid pin pops
  - Typographic coral split-burst impact
  - 3D Z-tunnel progressive glass dive whooshes -> Deep Cobalt sub-impact & sparkle
  - 4-digit padlock tumbler clicks -> shackle spring unlock + horizontal ribbon unfurl
  - Live iOS scroll ratchets + haptic menu slides (zero mouse clicks!)
  - Orbital odometer ticks (0 -> 142) + Sculptural switch OFF & emerald sweep resolve
  - 0.65s dramatic silence drop at 10.22..11.18s
"""
import array
import math
import random
import wave

SR = 48000
VOICE_IN = "tmp_iphone/voice_clean.wav"
OUT_WAV = "tmp_iphone/audio_final.wav"
random.seed(20261210)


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


def add_whip_whoosh(L, R, t0, dur=0.22, amp=0.085, pan=0.0, pitch_up=True):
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
        air_tone = math.sin(2 * math.pi * (220.0 + 480.0 * sweep) * t) * 0.14
        s = (band + air_tone) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_bubble_pop(L, R, t0, f0=340.0, f1=790.0, amp=0.072, pan=0.0):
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


def add_haptic_tap(L, R, t0, bright=1.0, amp=0.082):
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


def add_odometer_tick(L, R, t0, freq=1320.0, amp=0.040):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.022 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        env = math.exp(-u * 20.0) * min(1.0, u * 40.0)
        s = (math.sin(2 * math.pi * freq * t) * 0.62 + math.sin(2 * math.pi * 230.0 * t) * 0.38) * env * amp
        L[idx] += s * 0.96
        R[idx] += s * 1.04


def add_sub_impact(L, R, t0, amp=0.145):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.36 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        env = math.exp(-t * 9.5) * min(1.0, t / 0.005)
        f = 92.0 - 48.0 * min(1.0, t / 0.16)
        air = math.sin(2 * math.pi * 520.0 * t) * math.exp(-t * 40.0) * 0.14
        s = (math.sin(2 * math.pi * f * t) + air) * env * amp
        L[idx] += s
        R[idx] += s


def add_sparkle_resolve(L, R, t0, amp=0.070):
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


def add_pluck_note(L, R, t0, freq, amp=0.024, dur=0.38):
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
        (0.0, 11.8, (146.83, 220.00, 261.63)),
        (11.8, 25.0, (130.81, 196.00, 246.94)),
        (25.0, 39.0, (116.54, 174.61, 220.00)),
        (39.0, 50.0, (174.61, 220.00, 261.63)),
    ]

    beat = 60.0 / 112.0
    bt = 0.0
    beat_idx = 0
    while bt < dur_s - 0.1:
        if not (10.18 <= bt < 11.30):
            b_idx = min(len(env_blocks) - 1, int(bt * SR) // hop)
            duck = 1.0 - min(0.55, env_blocks[b_idx] * 4.2)
            cf = chords[-1][2]
            for c0, c1, freqs in chords:
                if c0 <= bt < c1:
                    cf = freqs
                    break
            note_f = cf[beat_idx % 3]
            add_pluck_note(L, R, bt, note_f, amp=0.022 * duck, dur=0.42)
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
                    ks = math.sin(2 * math.pi * kf * kt) * kenv * 0.036 * duck
                    L[idx] += ks
                    R[idx] += ks
        bt += beat
        beat_idx += 1

    for i in range(n):
        t = i / SR
        if 10.22 <= t < 11.45:
            if t < 10.38:
                drop = max(0.0, 1.0 - (t - 10.22) / 0.16)
            elif t < 11.18:
                drop = 0.0
            else:
                drop = min(1.0, (t - 11.18) / 0.27)
        else:
            drop = 1.0
        b_idx = min(len(env_blocks) - 1, i // hop)
        duck = 1.0 - min(0.60, env_blocks[b_idx] * 4.5)
        cf = chords[-1][2]
        for c0, c1, freqs in chords:
            if c0 <= t < c1:
                cf = freqs
                break
        pad = (0.50 * math.sin(2 * math.pi * (cf[0] * 0.5) * t) + 0.30 * math.sin(2 * math.pi * (cf[1] * 0.5) * t))
        bed = pad * 0.011 * duck * drop * min(1.0, t / 0.5)
        L[i] += bed
        R[i] += bed

    # 1) Scene 1 (0.00..3.70s) Living Timeline Ribbon + 3 Droplet Pops
    add_whip_whoosh(L, R, 0.05, dur=0.22, amp=0.070, pan=-0.20, pitch_up=True)
    for pt, f0, f1, pan in [(0.42, 340, 740, -0.25), (1.32, 380, 840, 0.0), (2.22, 420, 920, 0.25)]:
        add_bubble_pop(L, R, pt, f0=f0, f1=f1, amp=0.068, pan=pan)

    # 2) A-Roll (3.70..6.75s): Live clock counter badge glide
    add_whip_whoosh(L, R, 3.74, dur=0.18, amp=0.068, pan=-0.18, pitch_up=True)
    add_haptic_tap(L, R, 3.92, bright=1.08, amp=0.052)

    # 3) Scene 2 (6.75..10.37s) Kinetic Swiss Typography + Coral Split-Burst
    add_whip_whoosh(L, R, 6.72, dur=0.20, amp=0.075, pan=0.0, pitch_up=True)
    add_sub_impact(L, R, 7.65, amp=0.125)
    add_bubble_pop(L, R, 7.68, f0=360, f1=880, amp=0.070, pan=0.0)
    add_whip_whoosh(L, R, 8.65, dur=0.22, amp=0.070, pan=0.0, pitch_up=False)

    # 4) Scene 3 (11.83..15.65s) Flat 2D Waterfall Menu Cascade (5 clean steps)
    add_whip_whoosh(L, R, 11.82, dur=0.20, amp=0.068, pan=0.0, pitch_up=True)
    for k, st in enumerate([11.97, 12.37, 12.77, 13.17]):
        add_haptic_tap(L, R, st, bright=0.92 + k * 0.08, amp=0.068)
    add_haptic_tap(L, R, 13.61, bright=1.28, amp=0.082)
    add_bubble_pop(L, R, 13.63, f0=420, f1=880, amp=0.064)
    add_sparkle_resolve(L, R, 13.78, amp=0.048)

    # 5) A-Roll Encrypted Pill + Scene 4 Vault Break & Routine Ribbon (19.71..25.00s)
    add_whip_whoosh(L, R, 17.24, dur=0.16, amp=0.064, pan=-0.15, pitch_up=True)
    add_whip_whoosh(L, R, 19.65, dur=0.20, amp=0.075, pan=0.12, pitch_up=True)
    for kt, br in [(20.45, 0.92), (20.78, 1.00), (21.12, 1.08), (21.45, 1.18)]:
        add_haptic_tap(L, R, kt, bright=br, amp=0.076)
    add_sub_impact(L, R, 21.82, amp=0.148)
    add_whip_whoosh(L, R, 21.82, dur=0.24, amp=0.082, pan=0.0, pitch_up=True)
    for pt, pan in [(22.35, -0.22), (22.75, 0.0), (23.15, 0.22)]:
        add_bubble_pop(L, R, pt, f0=400, f1=880, amp=0.052, pan=pan)

    # 6) Scene 5 (27.20..39.04s) Live iOS Scroll & Screen Slide Walkthrough
    add_whip_whoosh(L, R, 27.15, dur=0.22, amp=0.080, pan=0.0, pitch_up=True)
    for st, br in [(27.42, 0.95), (28.72, 1.02), (31.02, 1.10), (34.42, 1.18), (37.42, 1.28)]:
        add_whip_whoosh(L, R, st - 0.08, dur=0.18, amp=0.052, pan=0.0, pitch_up=True)
        add_haptic_tap(L, R, st, bright=br, amp=0.084)
        add_bubble_pop(L, R, st + 0.06, f0=420, f1=860, amp=0.044)
    # Subtle scroll wheel ratchets as Settings/Location lists scroll down at 28.5..29.6 & 34.0..35.4s
    for rt in [28.60, 28.76, 28.92, 34.10, 34.24, 34.38, 34.52]:
        add_odometer_tick(L, R, rt, freq=1180, amp=0.028)

    # 7) Scene 6 (39.04..44.33s) Orbital Constellation -> Giant 142 Odometer
    add_whip_whoosh(L, R, 38.98, dur=0.22, amp=0.082, pan=0.10, pitch_up=True)
    num_ticks = 18
    for idx in range(num_ticks):
        u = idx / (num_ticks - 1)
        tick_t = 39.48 + (u ** 1.75) * 2.68
        add_odometer_tick(L, R, tick_t, freq=1220 + idx * 32, amp=0.036 + u * 0.014)
    add_bubble_pop(L, R, 42.18, f0=460, f1=980, amp=0.072)

    # 8) Scene 7 (44.33..47.50s) Sculptural Switch OFF + Emerald Sweep Wave Resolve
    add_whip_whoosh(L, R, 44.28, dur=0.20, amp=0.080, pan=-0.10, pitch_up=True)
    add_haptic_tap(L, R, 44.62, bright=0.95, amp=0.086)
    add_bubble_pop(L, R, 44.70, f0=520, f1=340, amp=0.058)
    add_whip_whoosh(L, R, 45.95, dur=0.24, amp=0.082, pan=0.15, pitch_up=True)
    add_haptic_tap(L, R, 46.02, bright=1.22, amp=0.084)
    add_sparkle_resolve(L, R, 46.08, amp=0.074)
    add_whip_whoosh(L, R, 47.42, dur=0.16, amp=0.068, pan=0.10, pitch_up=False)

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
