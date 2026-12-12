#!/usr/bin/env python3
"""
Synthesizes tasteful documentary background underscore and frame-accurate micro-SFX
for the Made by Mia 30-second Wi-Fi sensing video edit.
Pure Python standard library (48 kHz, 16-bit stereo WAV).
"""

import array
import math
import os
import random
import wave

SR = 48000
DUR = 30.0
N = int(SR * DUR)

os.makedirs("tmp_audio", exist_ok=True)


def write_wav(path: str, left: list[float], right: list[float], peak_norm: float = 0.85):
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
        sa = max(-32767, min(32767, int(a * gain * 32767)))
        sb = max(-32767, min(32767, int(b * gain * 32767)))
        buf.append(sa)
        buf.append(sb)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(buf.tobytes())


def one_pole_lp(samples: list[float], cutoff_hz: float) -> list[float]:
    rc = 1.0 / (2.0 * math.pi * cutoff_hz)
    dt = 1.0 / SR
    alpha = dt / (rc + dt)
    out = [0.0] * len(samples)
    y = 0.0
    for i, x in enumerate(samples):
        y += alpha * (x - y)
        out[i] = y
    return out


def add_felt_note(
    left: list[float],
    right: list[float],
    start_s: float,
    freq: float,
    dur_s: float,
    amp: float,
    pan: float = 0.0,
):
    """Warm felt-piano / editorial Rhodes-style tone with soft attack and natural decay."""
    i0 = max(0, int(start_s * SR))
    length = int(dur_s * SR)
    i1 = min(N, i0 + length)
    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    w1 = 2.0 * math.pi * freq / SR
    w2 = 2.0 * math.pi * (freq * 2.0) / SR
    w3 = 2.0 * math.pi * (freq * 3.0) / SR
    attack = int(0.045 * SR)
    for idx in range(i0, i1):
        k = idx - i0
        t = k / SR
        env_a = (k / attack) if k < attack else 1.0
        env_a = env_a * env_a * (3.0 - 2.0 * env_a)
        env_d = math.exp(-t * (1.15 if freq > 260 else 0.72))
        tail = 1.0
        rem = i1 - idx
        if rem < int(0.15 * SR):
            tail = rem / (0.15 * SR)
        # Warm harmonics heavily favoring fundamental
        sig = (
            math.sin(k * w1)
            + 0.22 * math.exp(-t * 2.8) * math.sin(k * w2 + 0.3)
            + 0.06 * math.exp(-t * 4.5) * math.sin(k * w3 + 0.9)
        )
        v = sig * env_a * env_d * tail
        left[idx] += v * gl
        right[idx] += v * gr


def add_pad_chord(
    left: list[float],
    right: list[float],
    start_s: float,
    dur_s: float,
    freqs: list[float],
    amp: float,
):
    """Subtle warm analog-style chord bed with slow breathing envelope."""
    i0 = max(0, int(start_s * SR))
    length = int(dur_s * SR)
    i1 = min(N, i0 + length)
    fade = int(min(1.1, dur_s * 0.28) * SR)
    for fi, f in enumerate(freqs):
        pan = -0.35 + 0.7 * (fi / max(1, len(freqs) - 1))
        gl = (amp / len(freqs)) * math.cos((pan + 1.0) * math.pi * 0.25)
        gr = (amp / len(freqs)) * math.sin((pan + 1.0) * math.pi * 0.25)
        w_l = 2.0 * math.pi * (f * 0.9992) / SR
        w_r = 2.0 * math.pi * (f * 1.0008) / SR
        phase0 = fi * 1.17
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
            vl = (math.sin(k * w_l + phase0) + 0.14 * math.sin(2.0 * k * w_l)) * env
            vr = (math.sin(k * w_r + phase0 + 0.4) + 0.14 * math.sin(2.0 * k * w_r)) * env
            left[idx] += vl * gl
            right[idx] += vr * gr


def generate_music_bed():
    left = [0.0] * N
    right = [0.0] * N

    # Editorial documentary progression (Fmaj7 -> Dm9 -> Bbmaj7 -> C6 -> Dm9 -> Bbmaj7 -> Fmaj7)
    chords = [
        (0.0, 5.0, [174.61, 220.00, 261.63, 329.63]),   # Fmaj7
        (4.2, 5.8, [146.83, 220.00, 261.63, 329.63]),   # Dm9
        (9.2, 5.4, [116.54, 174.61, 220.00, 293.66]),   # Bbmaj7
        (13.8, 4.8, [130.81, 196.00, 220.00, 329.63]),  # C6
        (17.8, 4.8, [146.83, 220.00, 261.63, 329.63]),  # Dm9
        (21.8, 4.4, [116.54, 174.61, 220.00, 293.66]),  # Bbmaj7
        (25.4, 4.6, [174.61, 220.00, 261.63, 329.63]),  # Fmaj7 resolve
    ]
    for st, du, freqs in chords:
        add_pad_chord(left, right, st, du, freqs, amp=0.22)

    # Sparse, human-paced felt piano arpeggio motif
    notes = [
        (0.25, 349.23, 2.2, 0.08, -0.2),
        (1.65, 440.00, 2.0, 0.06, 0.25),
        (3.35, 329.63, 2.6, 0.075, -0.15),
        (5.40, 293.66, 2.4, 0.07, 0.15),
        (7.10, 440.00, 2.1, 0.06, -0.25),
        (8.60, 523.25, 2.2, 0.05, 0.3),
        (10.20, 233.08, 2.8, 0.08, -0.1),
        (11.90, 349.23, 2.2, 0.065, 0.2),
        (13.40, 440.00, 2.0, 0.055, -0.2),
        (14.80, 392.00, 2.4, 0.065, 0.15),
        (16.60, 329.63, 2.0, 0.06, -0.25),
        (18.30, 293.66, 2.5, 0.075, 0.0),
        (20.40, 440.00, 2.2, 0.065, -0.2),
        (22.10, 349.23, 2.4, 0.065, 0.25),
        (24.50, 329.63, 2.2, 0.055, -0.15),
        (26.55, 349.23, 3.2, 0.085, -0.1),
        (27.55, 440.00, 2.4, 0.07, 0.2),
        (28.45, 523.25, 1.5, 0.055, 0.0),
    ]
    for st, fr, du, am, pn in notes:
        add_felt_note(left, right, st, fr, du, am, pn)

    # Subtle gentle pulse (muted felt kick-like sub tap every ~1.25s, pauses at 18-20s for camera impact)
    t = 0.5
    while t < 29.0:
        if not (18.0 <= t <= 20.1):
            i0 = int(t * SR)
            ln = int(0.14 * SR)
            for k in range(ln):
                if i0 + k >= N:
                    break
                tk = k / SR
                f = 78.0 * math.exp(-tk * 16.0) + 46.0
                env = math.sin(min(1.0, tk / 0.012) * math.pi * 0.5) * math.exp(-tk * 22.0)
                v = math.sin(2.0 * math.pi * f * tk) * env * 0.055
                left[i0 + k] += v
                right[i0 + k] += v
        t += 1.25

    # Warm master low-pass & fade in/out
    left = one_pole_lp(left, 1150.0)
    right = one_pole_lp(right, 1150.0)
    fin = int(0.9 * SR)
    fout = int(1.6 * SR)
    for i in range(fin):
        u = i / fin
        left[i] *= u
        right[i] *= u
    for i in range(fout):
        u = i / fout
        idx = N - 1 - i
        left[idx] *= u
        right[idx] *= u

    write_wav("tmp_audio/music_bed.wav", left, right, peak_norm=0.75)


def add_whoosh(left, right, center_s: float, dur_s: float, amp: float, brightness: float = 0.22):
    """Soft airy paper/light-sweep whoosh using filtered noise + subtle pan sweep."""
    rng = random.Random(int(center_s * 1000))
    ln = int(dur_s * SR)
    i0 = int((center_s - dur_s * 0.5) * SR)
    raw = [rng.uniform(-1.0, 1.0) for _ in range(ln)]
    y1 = 0.0
    y2 = 0.0
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        u = k / ln
        env = math.sin(u * math.pi) ** 2.2
        alpha = 0.015 + brightness * (math.sin(u * math.pi) ** 1.6)
        y1 += alpha * (raw[k] - y1)
        y2 += (alpha * 0.45) * (y1 - y2)
        bp = (y1 - y2 * 0.65) * env * amp
        pan = (u - 0.5) * 0.7
        left[idx] += bp * (0.5 - pan * 0.4) * 1.4
        right[idx] += bp * (0.5 + pan * 0.4) * 1.4


def add_pop(left, right, start_s: float, freq: float = 360.0, amp: float = 0.24, pan: float = 0.0):
    """Crisp, tactile minimalist acrylic/text-bar pop."""
    i0 = int(start_s * SR)
    ln = int(0.065 * SR)
    gl = amp * (0.5 - pan * 0.3) * 1.4
    gr = amp * (0.5 + pan * 0.3) * 1.4
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        t = k / SR
        f = freq * (1.0 + 0.85 * math.exp(-t * 95.0))
        env = math.sin(min(1.0, t / 0.004) * math.pi * 0.5) * math.exp(-t * 68.0)
        v = math.sin(2.0 * math.pi * f * t) * env
        left[idx] += v * gl
        right[idx] += v * gr


def add_louver_slice(left, right, start_s: float, amp: float = 0.28):
    """Tactile fluted-glass / vertical blind transition SFX (quick cascade of soft ticks + air)."""
    add_whoosh(left, right, start_s + 0.14, 0.34, amp * 0.85, brightness=0.30)
    for j in range(6):
        add_pop(left, right, start_s + j * 0.032, freq=520.0 + j * 45.0, amp=amp * 0.28, pan=-0.35 + j * 0.14)


def add_camera_slash(left, right, start_s: float, amp: float = 0.55):
    """Crisp optical shutter click + muted sub thud + diagonal slash swish."""
    rng = random.Random(1890)
    i0 = int(start_s * SR)
    ln = int(0.24 * SR)
    y = 0.0
    for k in range(ln):
        idx = i0 + k
        if idx < 0 or idx >= N:
            continue
        t = k / SR
        # Sharp mechanical shutter transient
        click = rng.uniform(-1.0, 1.0) * math.exp(-t * 140.0) * 0.55
        y += 0.28 * (click - y)
        # Muted documentary impact thud
        f_sub = 135.0 * math.exp(-t * 28.0) + 48.0
        thud = math.sin(2.0 * math.pi * f_sub * t) * math.exp(-t * 16.0) * 0.72
        v = (y + thud) * amp
        left[idx] += v
        right[idx] += v
    add_whoosh(left, right, start_s + 0.04, 0.18, amp * 0.7, brightness=0.38)


def add_warm_shimmer(left, right, start_s: float, base_freq: float = 523.25, amp: float = 0.18):
    """Subtle warm glass/harmonic bloom (used for floorlamp light-up and final reveal)."""
    for i, mult in enumerate([1.0, 1.5, 2.0]):
        add_felt_note(left, right, start_s + i * 0.05, base_freq * mult, 1.4, amp / (i + 1.0), pan=-0.2 + i * 0.2)


def generate_sfx_track():
    left = [0.0] * N
    right = [0.0] * N

    # Hook subtle pop on "Wi-Fi" red highlight bar
    add_pop(left, right, 0.72, freq=380.0, amp=0.22, pan=-0.1)
    add_pop(left, right, 1.95, freq=460.0, amp=0.14, pan=0.15)

    # Scene 1 -> 2 diagonal sunlit wipe (3.25s)
    add_whoosh(left, right, 3.22, 0.42, amp=0.45, brightness=0.20)
    add_pop(left, right, 3.55, freq=330.0, amp=0.16)
    add_pop(left, right, 6.75, freq=410.0, amp=0.24, pan=0.1)

    # Scene 2 -> 3 fluted-glass louver slice (9.80s)
    add_louver_slice(left, right, 9.68, amp=0.36)
    add_pop(left, right, 10.75, freq=390.0, amp=0.20, pan=-0.1)

    # Scene 3 -> 4 crisp paper slide-up (14.40s)
    add_whoosh(left, right, 14.38, 0.30, amp=0.38, brightness=0.24)
    add_pop(left, right, 15.35, freq=350.0, amp=0.20, pan=-0.15)
    add_pop(left, right, 16.85, freq=440.0, amp=0.22, pan=0.2)

    # Scene 4 -> 5 monochrome camera cutaway + crimson slash (18.10s / 18.92s)
    add_whoosh(left, right, 18.08, 0.22, amp=0.32, brightness=0.26)
    add_camera_slash(left, right, 18.88, amp=0.58)

    # Scene 5 -> 6 diagonal light wipe into Smart Homes & Assisted Living (20.20s)
    add_whoosh(left, right, 20.18, 0.42, amp=0.42, brightness=0.19)
    add_warm_shimmer(left, right, 21.15, base_freq=523.25, amp=0.16)  # floorlamp blooms
    add_whoosh(left, right, 22.15, 0.28, amp=0.26, brightness=0.18)  # gallery slide to assisted living
    add_pop(left, right, 22.55, freq=370.0, amp=0.20, pan=0.1)

    # Scene 6 -> 7 fluted-glass louver slice back to Mia finale (24.30s)
    add_louver_slice(left, right, 24.16, amp=0.36)
    add_warm_shimmer(left, right, 26.52, base_freq=440.0, amp=0.18)   # invisible signals bloom
    add_pop(left, right, 27.95, freq=390.0, amp=0.20, pan=0.0)

    write_wav("tmp_audio/sfx_track.wav", left, right, peak_norm=0.88)


if __name__ == "__main__":
    generate_music_bed()
    generate_sfx_track()
    print("Generated tmp_audio/music_bed.wav and tmp_audio/sfx_track.wav")
