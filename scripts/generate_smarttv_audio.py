#!/usr/bin/env python3
"""Subtle dark-mode tech documentary foley SFX + warm low-level studio pulse bed
for Smart TV Spying (46.1667s @ 48kHz stereo, peak limited to -1.5 dBFS)."""
import array
import math
import random
import wave

SR = 48000
VOICE_IN = "tmp_tv/voice_clean.wav"
OUT_WAV = "tmp_tv/audio_final.wav"
random.seed(20261208)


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


def add_whoosh(L, R, t0, dur=0.28, amp=0.065, pan=0.0):
    i0 = max(0, int(t0 * SR))
    cnt = int(dur * SR)
    lp = 0.0
    l_gain = amp * (1.0 - max(0.0, pan))
    r_gain = amp * (1.0 + min(0.0, pan))
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        u = k / max(1, cnt - 1)
        env = math.sin(u * math.pi) ** 1.7
        cutoff = 0.02 + 0.14 * (math.sin(u * math.pi) ** 1.2)
        noise = random.uniform(-1.0, 1.0)
        lp += cutoff * (noise - lp)
        s = lp * env
        L[idx] += s * l_gain
        R[idx] += s * r_gain


def add_shutter_click(L, R, t0, amp=0.075):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.055 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        u = k / max(1, cnt - 1)
        env1 = math.exp(-u * 28.0)
        env2 = math.exp(-max(0.0, u - 0.36) * 34.0) if u > 0.36 else 0.0
        tone = math.sin(2 * math.pi * (1650 - 650 * u) * (k / SR)) * 0.45
        tick = random.uniform(-1.0, 1.0) * 0.55
        s = (tone + tick) * (env1 * 0.75 + env2 * 0.55) * amp
        L[idx] += s * 0.96
        R[idx] += s * 1.04


def add_pop(L, R, t0, freq=520.0, amp=0.068):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.08 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        u = k / max(1, cnt - 1)
        env = math.exp(-u * 16.0) * min(1.0, u * 18.0)
        f = freq * (1.0 + 0.45 * math.exp(-u * 22.0))
        s = math.sin(2 * math.pi * f * (k / SR)) * env * amp
        L[idx] += s
        R[idx] += s


def add_chime(L, R, t0, f1=523.25, f2=659.25, amp=0.048):
    i0 = max(0, int(t0 * SR))
    cnt = int(0.42 * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        env = math.exp(-t * 7.5) * min(1.0, t / 0.012)
        s = (math.sin(2 * math.pi * f1 * t) * 0.6 + math.sin(2 * math.pi * f2 * t) * 0.4) * env * amp
        L[idx] += s * 0.95
        R[idx] += s * 1.05


def main():
    L, R, n = load_stereo_wav(VOICE_IN)
    dur_s = n / SR

    # Compute smooth voice envelope for subtle music bed ducking
    hop = 480  # 10ms
    env_blocks = []
    for i in range(0, n, hop):
        seg = L[i:i + hop]
        rms = math.sqrt(sum(x * x for x in seg) / max(1, len(seg)))
        env_blocks.append(rms)

    # Whisper-subtle moody ambient synth bed (D minor 9 -> F -> C -> Bb, calm documentary feel)
    chords = [
        (0.0, 12.0, (73.42, 110.00, 174.61, 220.00)),   # Dm
        (12.0, 24.0, (65.41, 98.00, 164.81, 196.00)),   # C
        (24.0, 32.5, (58.27, 87.31, 146.83, 174.61)),   # Bb (tension)
        (32.5, 48.0, (87.31, 130.81, 174.61, 220.00)),  # F (relief/solution)
    ]
    for i in range(n):
        t = i / SR
        fade_in = min(1.0, t / 0.8)
        fade_out = min(1.0, max(0.0, (dur_s - t) / 1.1))
        b_idx = min(len(env_blocks) - 1, i // hop)
        duck = 1.0 - min(0.55, env_blocks[b_idx] * 4.2)
        freqs = chords[-1][2]
        for c0, c1, cf in chords:
            if c0 <= t < c1:
                freqs = cf
                break
        pulse = 0.82 + 0.18 * math.sin(2 * math.pi * 0.95 * t)
        pad = (
            0.42 * math.sin(2 * math.pi * freqs[0] * t)
            + 0.28 * math.sin(2 * math.pi * freqs[1] * t)
            + 0.18 * math.sin(2 * math.pi * freqs[2] * t)
            + 0.12 * math.sin(2 * math.pi * freqs[3] * t)
        )
        bed = pad * 0.022 * pulse * duck * fade_in * fade_out
        L[i] += bed
        R[i] += bed

    # Hook 00:00 Smart TV screenshot shutter clicks
    for st in (0.48, 1.32, 2.18, 3.02):
        add_shutter_click(L, R, st, amp=0.072)

    # Smooth subtle whooshes on every scene cross-dissolve
    whoosh_times = [
        (3.45, -0.2),   # Hook TV graphic -> Mia
        (6.05, 0.2),    # Mia -> Ad broker graphic? (or smooth zoom)
        (9.32, -0.15),  # Clip 1 -> Clip 2 (ACR scene)
        (14.50, 0.15),  # ACR scene -> Mia
        (19.15, -0.2),  # Clip 2 -> Clip 3 (Sources board)
        (25.44, 0.2),   # Sources -> Pixel scan
        (28.32, -0.15), # Clip 3 -> Clip 4 (Cross-device ads)
        (32.40, 0.15),  # Solution pivot -> Privacy toggle
        (37.60, -0.2),  # Clip 4 -> Clip 5 (Streaming stick)
        (43.02, 0.1),   # Stick -> Closing Mia CTA
    ]
    for wt, pan in whoosh_times:
        add_whoosh(L, R, wt, dur=0.26, amp=0.058, pan=pan)

    # Tactile UI pops & toggle clicks synced to motion graphics
    add_pop(L, R, 12.15, freq=460, amp=0.068)     # ACR toggle ON
    add_pop(L, R, 20.10, freq=520, amp=0.062)     # Netflix tile
    add_pop(L, R, 21.85, freq=580, amp=0.062)     # Live Cable tile
    add_pop(L, R, 23.60, freq=640, amp=0.062)     # Gaming HDMI tile
    add_pop(L, R, 29.80, freq=500, amp=0.055)     # Phone ad sync
    add_pop(L, R, 30.80, freq=560, amp=0.055)     # Laptop ad sync
    add_chime(L, R, 35.65, 523.25, 659.25, 0.052) # Privacy setting disabled!
    add_chime(L, R, 41.20, 587.33, 783.99, 0.050) # Wi-Fi off + streaming stick!

    # Measure raw peak & soft-limit to -1.5 dBFS (0.8414)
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
