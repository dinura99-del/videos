#!/usr/bin/env python3
"""
Editorial Studio Sound Design for "Why Red Means Stop & Green Means Go" (65.000s @ 48kHz stereo).
Synced to flat 2D motion graphics scenes:
  - 0.00..7.40s: Act 1 Color Spectrum Wheel -> Red & Green Signal Discs
  - 7.40..14.00s: Act 2 Early Trains, Light Waves & Major Flaw with Green
  - 14.00..25.55s: Act 3 Red Longest Wavelength Cuts Through Fog, Rain & Dust
  - 25.55..32.00s: Act 4 Early Railways Used White for Go -> Dangerous Mistake
  - 32.00..39.10s: Act 5 Night Track: Broken Red Lens / Bright White Confusion
  - 39.10..43.80s: Act 6 Switch to Green + Minus Reveal
  - 43.80..52.20s: Act 7 Green Weak in Fog + Confused With Other Lights
  - 52.20..60.00s: Act 8 Yellow Warning Added + Tuned Toward Blue-Green
  - 60.00..65.00s: Act 9 Finale — Light Physics Solving Human Mistakes
"""
import array
import math
import random
import wave

SR = 48000
VOICE_IN = "tmp_colors/voice_clean.wav"
OUT_WAV = "tmp_colors/audio_final.wav"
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
        air = math.sin(2 * math.pi * (200.0 + 420.0 * sweep) * t) * 0.14
        s = (band + air) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_signal_clack(L, R, t0, bright=1.0, amp=0.075):
    """Crisp mechanical signal relay / semaphore clack."""
    i0 = max(0, int(t0 * SR))
    cnt = int(0.052 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        e1 = math.exp(-u * 14.0) * min(1.0, u * 40.0)
        e2 = math.exp(-u * 28.0) * min(1.0, u * 50.0)
        body = math.sin(2 * math.pi * (165.0 - 55.0 * u) * t) * 0.62 * e1
        click = math.sin(2 * math.pi * (820.0 * bright) * t) * 0.30 * e2
        s = (body + click) * amp
        L[idx] += s
        R[idx] += s


def add_glass_shatter(L, R, t0, amp=0.105):
    """Sharp crystalline crack for broken red glass lens."""
    i0 = max(0, int(t0 * SR))
    cnt = int(0.24 * SR)
    hp = 0.0
    prev = 0.0
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        noise = random.uniform(-1.0, 1.0)
        hp = 0.85 * (hp + noise - prev)
        prev = noise
        burst = math.exp(-u * 18.0) * (0.65 + 0.35 * math.sin(2 * math.pi * 2400.0 * t))
        ping = (
            math.sin(2 * math.pi * 1860.0 * t) * 0.45
            + math.sin(2 * math.pi * 2790.0 * t) * 0.35
        ) * math.exp(-u * 11.0)
        s = (hp * burst * 0.6 + ping * 0.4) * amp
        L[idx] += s * 0.94
        R[idx] += s * 1.06


def add_low_pulse(L, R, t0, dur=0.45, f0=102.0, f1=60.0, amp=0.095):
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


def add_chime_resolve(L, R, t0, notes=(523.25, 659.25, 783.99), amp=0.052):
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

    # Editorial plucked chord bed: Fmaj9 -> Dm9 -> Bbmaj7 -> C6
    chords = [
        (0.0, 14.0, (174.61, 220.00, 261.63)),
        (14.0, 25.55, (146.83, 220.00, 261.63)),
        (25.55, 39.10, (116.54, 174.61, 220.00)),
        (39.10, 52.20, (130.81, 196.00, 246.94)),
        (52.20, 65.50, (174.61, 220.00, 261.63)),
    ]

    beat = 60.0 / 106.0
    bt = 0.0
    beat_idx = 0
    while bt < dur_s - 0.18:
        # Dramatic beat drops during tension / broken lens warning
        if not ((12.00 <= bt < 13.80) or (29.40 <= bt < 31.80) or (36.00 <= bt < 38.90)):
            b_idx = min(len(env_blocks) - 1, int(bt * SR) // hop)
            duck = 1.0 - min(0.56, env_blocks[b_idx] * 4.2)
            cf = chords[-1][2]
            for c0, c1, freqs in chords:
                if c0 <= bt < c1:
                    cf = freqs
                    break
            note_f = cf[beat_idx % 3]
            add_pluck_note(L, R, bt, note_f, amp=0.019 * duck, dur=0.40)
            if beat_idx % 2 == 0:
                i0 = int(bt * SR)
                kcnt = int(0.11 * SR)
                for k in range(kcnt):
                    idx = i0 + k
                    if idx >= n:
                        break
                    kt = k / SR
                    kenv = math.exp(-kt * 26.0) * min(1.0, kt / 0.003)
                    kf = 78.0 - 34.0 * min(1.0, kt / 0.07)
                    ks = math.sin(2 * math.pi * kf * kt) * kenv * 0.030 * duck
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

    # Act 1 (0.00..7.40s): Color wheel collapse -> Red & Green
    add_signal_clack(L, R, 4.45, bright=1.05, amp=0.068)
    add_signal_clack(L, R, 5.90, bright=1.18, amp=0.068)

    # Act 2 (7.40..14.00s): Trains, Light waves, Green flaw
    add_whip_whoosh(L, R, 7.34, dur=0.22, amp=0.068, pan=0.0, pitch_up=True)
    add_signal_clack(L, R, 8.75, bright=0.90, amp=0.065)
    add_whip_whoosh(L, R, 10.05, dur=0.18, amp=0.060, pan=0.12, pitch_up=True)
    add_low_pulse(L, R, 11.75, dur=0.50, f0=98.0, f1=58.0, amp=0.095)

    # Act 3 (14.00..25.55s): Red long wave cuts fog
    add_whip_whoosh(L, R, 13.94, dur=0.22, amp=0.068, pan=-0.10, pitch_up=True)
    add_signal_clack(L, R, 18.20, bright=1.0, amp=0.055)
    add_chime_resolve(L, R, 23.80, notes=(587.33, 739.99), amp=0.045)

    # Act 4 (25.55..32.00s): Early railways White = Go -> Mistake
    add_whip_whoosh(L, R, 25.48, dur=0.22, amp=0.068, pan=0.0, pitch_up=True)
    add_signal_clack(L, R, 27.40, bright=1.22, amp=0.066)
    add_low_pulse(L, R, 29.85, dur=0.52, f0=102.0, f1=56.0, amp=0.105)

    # Act 5 (32.00..39.10s): Night track broken red glass lens
    add_whip_whoosh(L, R, 31.94, dur=0.24, amp=0.072, pan=0.0, pitch_up=False)
    add_glass_shatter(L, R, 33.15, amp=0.110)
    add_low_pulse(L, R, 36.25, dur=0.65, f0=92.0, f1=52.0, amp=0.110)

    # Act 6 (39.10..43.80s): Switch to Green + Minus
    add_whip_whoosh(L, R, 39.04, dur=0.22, amp=0.068, pan=0.0, pitch_up=True)
    add_signal_clack(L, R, 40.05, bright=1.12, amp=0.068)
    add_low_pulse(L, R, 42.30, dur=0.45, f0=96.0, f1=60.0, amp=0.095)

    # Act 7 (43.80..52.20s): Fog weakness + confusion
    add_whip_whoosh(L, R, 43.74, dur=0.22, amp=0.068, pan=0.0, pitch_up=False)
    add_signal_clack(L, R, 49.40, bright=0.95, amp=0.058)

    # Act 8 (52.20..60.00s): Yellow inserted + Blue-Green tune
    add_whip_whoosh(L, R, 52.14, dur=0.22, amp=0.068, pan=0.0, pitch_up=True)
    add_signal_clack(L, R, 53.70, bright=1.25, amp=0.072)  # yellow snaps in
    add_chime_resolve(L, R, 57.90, notes=(523.25, 659.25), amp=0.052)  # blue-green tune

    # Act 9 (60.00..65.00s): Finale
    add_whip_whoosh(L, R, 59.94, dur=0.22, amp=0.064, pan=0.0, pitch_up=True)
    add_chime_resolve(L, R, 63.65, notes=(523.25, 659.25, 783.99), amp=0.058)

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
