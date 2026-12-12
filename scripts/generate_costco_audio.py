#!/usr/bin/env python3
"""
Reference-Matched Sound Design for Made by Mia — Costco $1.50 Editorial Reel (v5)

Models the crisp, tight, modern After Effects / social-reel SFX heard in the 3 Pinterest references:
  - Crisp 3ms mechanical/UI clicks for rapid word-by-word reveals
  - Tight upward-sweeping bubble pops for accent badges & bars
  - Silky bandpass-swept stereo air whooshes for light-wipe transitions
  - Fast high-frequency friction slashes for animated strikethroughs
  - Bright glassy bell dings for hero stat moments (like Ref 1's chime)
  - Controlled warm sub-hits ONLY on major narrative punches
  - Minimal, ultra-clean subtle ambient groove bed (tucked well below Mia's voice, zero cheesy piano!)

48 kHz, 16-bit stereo WAV using pure Python standard library.
"""

import array
import math
import os
import random
import wave

SR = 48000
DUR = 50.0
N = int(SR * DUR)

os.makedirs("tmp_costco", exist_ok=True)


def write_wav(path: str, left: list[float], right: list[float], peak_norm: float = 0.88):
    mx = 1e-9
    for a, b in zip(left, right):
        va = abs(a)
        vb = abs(b)
        if va > mx:
            mx = va
        if vb > mx:
            mx = vb
    gain = min(1.0, peak_norm / mx) if mx > peak_norm else 1.0
    buf = array.array("h")
    for a, b in zip(left, right):
        buf.append(max(-32767, min(32767, int(a * gain * 32767))))
        buf.append(max(-32767, min(32767, int(b * gain * 32767))))
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(buf.tobytes())


def biquad_lp(samples: list[float], cutoff_hz: float) -> list[float]:
    rc = 1.0 / (2.0 * math.pi * cutoff_hz)
    dt = 1.0 / SR
    a = dt / (rc + dt)
    out = [0.0] * len(samples)
    y1 = y2 = 0.0
    for i, x in enumerate(samples):
        y1 += a * (x - y1)
        y2 += a * (y1 - y2)
        out[i] = y2
    return out


# ============================================================================
# REALISTIC TIGHT EDITORIAL SFX PRIMITIVES
# ============================================================================
def add_click(left, right, t_s, amp=0.14, pitch=2900.0, pan=0.0):
    """Ultra-crisp 8ms tactile keyboard/mouse click (Ref 1 & Ref 2 word pop tick)."""
    rng = random.Random(int(t_s * 48000) + int(pitch))
    i0 = int(t_s * SR)
    ln = int(0.012 * SR)
    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    prev = 0.0
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        tk = k / SR
        noise = rng.uniform(-1.0, 1.0)
        hp = noise - 0.82 * prev
        prev = noise
        env_n = math.exp(-tk * 620.0)
        env_t = math.exp(-tk * 380.0)
        body = math.sin(2.0 * math.pi * pitch * tk) * 0.55 + math.sin(2.0 * math.pi * (pitch * 0.42) * tk) * 0.45
        v = hp * env_n * 0.55 + body * env_t * 0.45
        left[idx] += v * gl
        right[idx] += v * gr


def add_bubble_pop(left, right, t_s, amp=0.22, f0=240.0, f1=760.0, dur=0.036, pan=0.0):
    """Crisp upward-sweeping Reels bubble pop (exact Ref 1/2/3 badge pop)."""
    i0 = int(t_s * SR)
    ln = int(dur * SR)
    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    phase = 0.0
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        u = k / ln
        # Fast upward pitch flick
        freq = f0 + (f1 - f0) * (u ** 0.55)
        phase += 2.0 * math.pi * freq / SR
        env = math.sin(u * math.pi) ** 1.6 * math.exp(-u * 2.2)
        v = math.sin(phase) * env
        left[idx] += v * gl
        right[idx] += v * gr


def add_air_whoosh(left, right, center_s, dur=0.28, amp=0.30, dir_pan=1.0, bright=1.0):
    """Silky modern resonant stereo air swish for clean light-wipe transitions (Ref 2)."""
    rng = random.Random(int(center_s * 10000))
    ln = int(dur * SR)
    i0 = int((center_s - dur * 0.45) * SR)
    # 2-pole SVF bandpass sweep
    low = band = 0.0
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        u = k / ln
        # Asymmetric rush-in, airy tail-out
        env = (u ** 1.4) * ((1.0 - u) ** 2.1) * 14.0
        # Sweep center freq: 260 Hz -> 2500 Hz -> 420 Hz
        sweep = math.sin(u * math.pi) ** 1.5
        fc = (260.0 + 2250.0 * bright * sweep)
        f = 2.0 * math.sin(math.pi * min(fc, 9000.0) / SR)
        q = 0.52
        raw = rng.uniform(-1.0, 1.0)
        low += f * band
        high = raw - low - q * band
        band += f * high
        sig = (band * 0.82 + high * 0.08 * sweep) * env * amp
        pan = (u - 0.5) * 0.8 * dir_pan
        left[idx] += sig * math.cos((pan + 1.0) * math.pi * 0.25)
        right[idx] += sig * math.sin((pan + 1.0) * math.pi * 0.25)


def add_slash(left, right, t_s, dur=0.11, amp=0.20, pan=0.0):
    """Fast crisp marker/pen strike swish for animated strikethroughs (Ref 3)."""
    rng = random.Random(int(t_s * 9973))
    ln = int(dur * SR)
    i0 = int(t_s * SR)
    low = band = 0.0
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        u = k / ln
        env = math.sin(u * math.pi) ** 1.2 * math.exp(-u * 1.4)
        fc = 1400.0 + 3400.0 * u
        f = 2.0 * math.sin(math.pi * fc / SR)
        raw = rng.uniform(-1.0, 1.0)
        low += f * band
        high = raw - low - 0.35 * band
        band += f * high
        sig = band * env * amp
        p = pan + (u - 0.5) * 0.45
        left[idx] += sig * math.cos((p + 1.0) * math.pi * 0.25)
        right[idx] += sig * math.sin((p + 1.0) * math.pi * 0.25)


def add_sub_hit(left, right, t_s, amp=0.34, dur=0.22):
    """Clean, tight warm sub-bass punch on big reveal words (zero muddy boom)."""
    i0 = int(t_s * SR)
    ln = int(dur * SR)
    phase = 0.0
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        tk = k / SR
        freq = 115.0 * math.exp(-tk * 26.0) + 46.0
        phase += 2.0 * math.pi * freq / SR
        atk = min(1.0, tk / 0.004)
        dec = math.exp(-tk * 15.0)
        v = math.tanh(math.sin(phase) * 1.25) * atk * dec * amp
        left[idx] += v
        right[idx] += v


def add_sparkle_ding(left, right, t_s, base_hz=1046.5, amp=0.14, pan=0.0):
    """Bright glassy modern bell chime (like Ref 1's 'digital products' ping!)."""
    i0 = int(t_s * SR)
    ln = int(0.42 * SR)
    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        tk = k / SR
        atk = min(1.0, tk / 0.003)
        s = (
            math.sin(2.0 * math.pi * base_hz * tk) * math.exp(-tk * 9.5)
            + 0.42 * math.sin(2.0 * math.pi * (base_hz * 2.0) * tk) * math.exp(-tk * 14.0)
            + 0.16 * math.sin(2.0 * math.pi * (base_hz * 3.01) * tk) * math.exp(-tk * 22.0)
        )
        v = s * atk
        left[idx] += v * gl
        right[idx] += v * gr


def add_tick_roll(left, right, t0, t1, count, amp=0.085, f_start=1900.0, f_end=2900.0):
    """Rapid crisp counter/number spin ticks (e.g., 01 -> 40 decades, 2025 -> 1985)."""
    for i in range(count):
        u = i / max(1, count - 1)
        # Ease spacing slightly so ticks slow down at landing!
        ts = t0 + (t1 - t0) * (1.0 - (1.0 - u) ** 1.45)
        add_click(left, right, ts, amp=amp * (0.75 + 0.35 * u), pitch=f_start + (f_end - f_start) * u, pan=(u - 0.5) * 0.2)


# ============================================================================
# MINIMAL MODERN BACKGROUND GROOVE (Like Ref 2 — subtle, sleek, zero cheesy piano!)
# ============================================================================
def generate_music():
    left = [0.0] * N
    right = [0.0] * N

    # Deep warm muted synth pad (Am9 -> Fmaj7 -> Cmaj9 -> G6) at low ambient level
    chords = [
        [110.0, 164.81, 196.0, 246.94],
        [87.31, 130.81, 164.81, 220.0],
        [130.81, 196.0, 246.94, 293.66],
        [98.0, 146.83, 196.0, 246.94],
    ]
    step = 4.0
    t = 0.0
    ci = 0
    while t < DUR:
        dur = min(step + 0.6, DUR - t)
        i0 = int(t * SR)
        i1 = min(N, i0 + int(dur * SR))
        fade = int(0.85 * SR)
        freqs = chords[ci % len(chords)]
        for fi, f in enumerate(freqs):
            pan = -0.35 + 0.70 * (fi / max(1, len(freqs) - 1))
            gl = (0.16 / len(freqs)) * math.cos((pan + 1.0) * math.pi * 0.25)
            gr = (0.16 / len(freqs)) * math.sin((pan + 1.0) * math.pi * 0.25)
            wl = 2.0 * math.pi * (f * 0.9992) / SR
            wr = 2.0 * math.pi * (f * 1.0008) / SR
            for idx in range(i0, i1):
                k = idx - i0
                rem = i1 - idx
                env = 1.0
                if k < fade:
                    u = k / fade
                    env = u * u * (3.0 - 2.0 * u)
                elif rem < fade:
                    u = rem / fade
                    env = u * u * (3.0 - 2.0 * u)
                left[idx] += math.sin(k * wl + fi) * env * gl
                right[idx] += math.sin(k * wr + fi + 0.4) * env * gr
        ci += 1
        t += step

    # Soft modern muted 108 BPM sidechain-feel pulse + crisp whisper shaker
    beat = 60.0 / 108.0
    rng = random.Random(4201)
    bt = 0.0
    bi = 0
    while bt < DUR - 0.5:
        i0 = int(bt * SR)
        # Soft muffled kick on beats 1 and 3
        if bi % 2 == 0:
            ln = int(0.11 * SR)
            ph = 0.0
            for k in range(ln):
                if i0 + k >= N:
                    break
                tk = k / SR
                ph += 2.0 * math.pi * (78.0 * math.exp(-tk * 24.0) + 45.0) / SR
                env = min(1.0, tk / 0.006) * math.exp(-tk * 22.0)
                v = math.sin(ph) * env * 0.11
                left[i0 + k] += v
                right[i0 + k] += v
        # Whisper soft off-beat hat tick
        hi0 = int((bt + beat * 0.5) * SR)
        hln = int(0.025 * SR)
        prev = 0.0
        for k in range(hln):
            if hi0 + k >= N:
                break
            tk = k / SR
            raw = rng.uniform(-1.0, 1.0)
            hp = raw - 0.9 * prev
            prev = raw
            v = hp * math.exp(-tk * 160.0) * 0.018
            left[hi0 + k] += v * (0.85 if bi % 2 == 0 else 1.15)
            right[hi0 + k] += v * (1.15 if bi % 2 == 0 else 0.85)
        bt += beat
        bi += 1

    left = biquad_lp(left, 680.0)
    right = biquad_lp(right, 680.0)

    # Smooth fade in/out
    fin, fout = int(0.6 * SR), int(1.4 * SR)
    for i in range(fin):
        u = i / fin
        left[i] *= u
        right[i] *= u
    for i in range(fout):
        u = i / fout
        left[N - 1 - i] *= u
        right[N - 1 - i] *= u

    write_wav("tmp_costco/music_bed.wav", left, right, peak_norm=0.72)


# ============================================================================
# FRAME-ACCURATE SFX TIMELINE (Every single movement gets a matched foley sound!)
# ============================================================================
def generate_sfx():
    left = [0.0] * N
    right = [0.0] * N

    # SCENE 1 (0.00 - 5.55s): Word-by-word A-roll captions
    add_click(left, right, 0.12, 0.12, 2600, -0.1)       # "A hot dog"
    add_click(left, right, 0.52, 0.11, 2900, 0.1)        # "for just"
    add_sub_hit(left, right, 1.02, 0.28)                 # "$1.50?" punch
    add_sparkle_ding(left, right, 1.04, 1174.66, 0.13)   # "$1.50?" glint ding!
    add_click(left, right, 3.08, 0.11, 2700, -0.1)       # "In America,"
    add_bubble_pop(left, right, 3.74, 0.24, 240, 820)    # cobalt bar "impossible"
    add_click(left, right, 4.18, 0.13, 3200, 0.15)       # "today." + pointer arrow

    # Light wipe 1 -> 2 (5.42s)
    add_air_whoosh(left, right, 5.50, 0.30, 0.34, 1.0, 1.1)

    # SCENE 2 (5.55 - 8.15s): Cutaway — "40 YEARS" counter
    add_tick_roll(left, right, 5.66, 6.85, 11, 0.08, 2100, 3200)
    add_sparkle_ding(left, right, 6.88, 1046.5, 0.12, 0.1)
    add_bubble_pop(left, right, 7.12, 0.20, 280, 740, pan=-0.1)

    # Light wipe 2 -> 2B A-roll (8.10s)
    add_air_whoosh(left, right, 8.12, 0.24, 0.26, -1.0, 0.9)
    add_click(left, right, 8.32, 0.11, 2700, 0.0)
    add_bubble_pop(left, right, 8.85, 0.21, 260, 780)    # "clever reason"
    add_click(left, right, 9.38, 0.13, 3100, 0.1)        # "why."

    # Light wipe -> Scene 3 Cutaway (10.02s)
    add_air_whoosh(left, right, 10.02, 0.30, 0.34, 1.0, 1.0)

    # SCENE 3 (10.05 - 14.35s): "started back in 1985" reverse reel + hot dog & soda icons
    add_bubble_pop(left, right, 10.42, 0.19, 300, 820, pan=-0.25)  # hot dog icon
    add_bubble_pop(left, right, 10.95, 0.19, 340, 880, pan=0.25)   # soda icon
    add_tick_roll(left, right, 11.45, 12.32, 9, 0.085, 2900, 1950) # 2025 -> 1985
    add_sub_hit(left, right, 12.34, 0.24)
    add_sparkle_ding(left, right, 12.36, 1318.5, 0.12)

    # Slide transition -> Scene 4 Graph (14.42s)
    add_air_whoosh(left, right, 14.45, 0.26, 0.28, -1.0, 1.0)

    # SCENE 4 (14.50 - 19.95s): Clean floating line graph (+190% vs $1.50 flat)
    add_click(left, right, 14.70, 0.12, 2700, 0.0)
    add_air_whoosh(left, right, 16.05, 0.55, 0.14, 1.0, 0.7)       # curve rising swish
    add_bubble_pop(left, right, 17.18, 0.20, 320, 860, pan=0.25)   # "+190%" dot
    add_bubble_pop(left, right, 18.08, 0.24, 240, 760, pan=-0.15)  # "$1.50" flat lock
    add_sparkle_ding(left, right, 18.88, 1046.5, 0.12, 0.25)       # "$1.50" tag ping

    # Light wipe -> Scene 5 A-roll (19.95s)
    add_air_whoosh(left, right, 19.95, 0.28, 0.32, 1.0, 1.1)

    # SCENE 5 (19.95 - 25.05s): Mia A-roll — "rising costs" -> "REFUSED"
    add_click(left, right, 20.28, 0.12, 2600, -0.1)
    add_bubble_pop(left, right, 20.82, 0.20, 260, 780)
    add_click(left, right, 22.38, 0.12, 2800, 0.0)
    add_sub_hit(left, right, 22.86, 0.34)                          # "REFUSED" punch!
    add_bubble_pop(left, right, 22.86, 0.22, 200, 680)
    add_slash(left, right, 23.48, 0.11, 0.20, 0.2)                 # "$2.50" strike

    # Light wipe -> Scene 6 Cutaway (25.02s)
    add_air_whoosh(left, right, 25.02, 0.30, 0.34, -1.0, 1.05)

    # SCENE 6 (25.05 - 29.95s): "cheap meal" slash -> "a promise" + checkmark glint
    add_click(left, right, 25.24, 0.12, 2600, 0.0)
    add_slash(left, right, 26.32, 0.13, 0.24, 0.0)                 # slash "cheap meal"
    add_air_whoosh(left, right, 27.45, 0.24, 0.24, 1.0, 0.9)
    add_sub_hit(left, right, 27.68, 0.28)                          # "a promise"
    add_bubble_pop(left, right, 27.72, 0.20, 320, 880)
    add_sparkle_ding(left, right, 28.02, 1174.66, 0.13, 0.0)
    add_sparkle_ding(left, right, 28.14, 1567.98, 0.11, 0.15)      # dual harmonic chime!

    # Light wipe -> Scene 7 A-roll (29.95s)
    add_air_whoosh(left, right, 29.95, 0.26, 0.30, 1.0, 1.0)

    # SCENE 7 (29.95 - 34.10s): Mia A-roll — "Why keep it so cheap?" / "REMEMBER"
    add_click(left, right, 30.26, 0.12, 2800, -0.1)
    add_bubble_pop(left, right, 30.74, 0.22, 290, 840)             # "so cheap?"
    add_click(left, right, 31.96, 0.12, 2600, 0.0)
    add_bubble_pop(left, right, 32.36, 0.24, 240, 800)             # "REMEMBER"
    add_click(left, right, 32.86, 0.13, 3100, 0.15)                # pointer arrow

    # Light wipe -> Scene 8 Cutaway (34.08s)
    add_air_whoosh(left, right, 34.08, 0.28, 0.32, -1.0, 1.05)

    # SCENE 8 (34.10 - 39.75s): 3-node horizontal flow + "selling hot dogs" slash
    add_bubble_pop(left, right, 34.28, 0.20, 260, 740, pan=-0.35)  # Shoppers
    add_click(left, right, 34.78, 0.10, 2900, -0.12)               # arrow 1
    add_bubble_pop(left, right, 35.02, 0.20, 310, 820, pan=0.0)    # Visits
    add_click(left, right, 35.50, 0.10, 3100, 0.12)                # arrow 2
    add_bubble_pop(left, right, 35.74, 0.23, 360, 920, pan=0.35)   # Loyalty
    add_sparkle_ding(left, right, 35.80, 1318.5, 0.12, 0.3)
    add_air_whoosh(left, right, 37.18, 0.24, 0.24, 1.0, 0.95)
    add_slash(left, right, 38.08, 0.13, 0.25, 0.0)                 # slash "selling hot dogs"

    # Light wipe -> Scene 9 A-roll Finale (39.78s)
    add_air_whoosh(left, right, 39.78, 0.30, 0.34, 1.0, 1.1)

    # SCENE 9 (39.78 - 50.00s): Mia A-roll Finale
    add_click(left, right, 40.22, 0.12, 2700, 0.0)
    add_bubble_pop(left, right, 41.22, 0.24, 260, 820)             # "real value."
    add_sparkle_ding(left, right, 41.28, 1046.5, 0.11)
    add_click(left, right, 43.90, 0.12, 2600, -0.1)
    add_sub_hit(left, right, 44.78, 0.24)                          # "FAMOUS"
    add_click(left, right, 45.32, 0.12, 3000, 0.1)
    add_click(left, right, 47.46, 0.11, 2800, 0.0)
    add_bubble_pop(left, right, 47.76, 0.24, 300, 880)             # "buy one?"
    add_sparkle_ding(left, right, 47.82, 1318.5, 0.12)

    write_wav("tmp_costco/sfx_track.wav", left, right, peak_norm=0.88)


if __name__ == "__main__":
    print("Synthesizing subtle modern ambient groove...")
    generate_music()
    print("Synthesizing reference-matched crisp editorial SFX...")
    generate_sfx()
    print("Done.")
