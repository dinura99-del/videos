#!/usr/bin/env python3
"""
Cozy Korean-vlog inspired music-box / kalimba melody + ASMR scrapbook foley SFX
for "Dinu's Purple Diary" 16:9 YouTube Intro (10.000s @ 48kHz stereo).
Warm felt harmonics, gentle room reverb, zero harsh synthetic buzz.
"""
import wave
import array
import math
import random
import os

SR = 48000
DUR = 10.0
N = int(SR * DUR)
OUT_WAV = "tmp_diary/diary_audio.wav"

random.seed(77)

def add_stereo(L, R, t_sec, samples, gain=1.0, pan=0.0):
    i0 = int(t_sec * SR)
    gl = gain * math.cos((pan + 1.0) * math.pi * 0.25) * 1.15
    gr = gain * math.sin((pan + 1.0) * math.pi * 0.25) * 1.15
    for i, s in enumerate(samples):
        j = i0 + i
        if 0 <= j < N:
            L[j] += s * gl
            R[j] += s * gr

def gen_kalimba_note(freq, dur=1.45, brightness=0.32):
    """Warm wooden kalimba / felt music-box pluck with soft mallet attack."""
    n = int(dur * SR)
    out = [0.0] * n
    # Soft damped harmonics
    for i in range(n):
        t = i / SR
        atk = 1.0 - math.exp(-t * 420.0)
        e1 = math.exp(-t * 2.55)
        e2 = math.exp(-t * 6.2)
        e3 = math.exp(-t * 14.0)
        # Subtle warm vibrato
        vib = 1.0 + 0.0018 * math.sin(2.0 * math.pi * 4.8 * t)
        f = freq * vib
        s = (
            math.sin(2.0 * math.pi * f * t) * e1 * 0.78
            + math.sin(2.0 * math.pi * f * 2.0 * t) * e2 * (0.24 * brightness * 2.0)
            + math.sin(2.0 * math.pi * f * 3.0 * t) * e3 * (0.09 * brightness * 2.0)
            + random.uniform(-1, 1) * math.exp(-t * 260.0) * 0.045  # felt tine pluck
        )
        out[i] = s * atk
    return out

def gen_felt_pad(freqs, dur=2.6):
    """Whisper-soft warm Rhodes/felt chord bed underneath the kalimba."""
    n = int(dur * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        env = math.sin(min(1.0, t / 0.45) * math.pi * 0.5) * min(1.0, (dur - t) / 0.55)
        s = 0.0
        for fi, f in enumerate(freqs):
            s += math.sin(2.0 * math.pi * f * t + fi * 0.7) * 0.24
            s += math.sin(2.0 * math.pi * f * 2.0 * t) * 0.03 * math.exp(-t * 1.4)
        out[i] = s * env
    return out

def gen_wood_knock():
    """Cute gentle acoustic wooden knock on the purple heart door."""
    dur = 0.14
    n = int(dur * SR)
    out = [0.0] * n
    y1 = 0.0
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 52.0)
        f = 245.0 + 95.0 * math.exp(-t * 140.0)
        body = math.sin(2.0 * math.pi * f * t) * 0.78 + math.sin(2.0 * math.pi * 510.0 * t) * math.exp(-t * 95.0) * 0.35
        tap = random.uniform(-1, 1) * math.exp(-t * 280.0) * 0.42
        raw = (body + tap) * env * min(1.0, t / 0.002)
        y1 = 0.55 * raw + 0.45 * y1
        out[i] = y1
    return out

def gen_page_flip(dur=0.36):
    """Tactile ASMR hardcover diary page turn / paper rustle."""
    n = int(dur * SR)
    out = [0.0] * n
    x1 = x2 = y1 = y2 = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        env = (math.sin(u * math.pi) ** 1.25) * (0.7 + 0.3 * math.sin(u * math.pi * 3.0))
        fc = 950.0 + 1850.0 * math.sin(u * math.pi * 0.9)
        w0 = 2.0 * math.pi * fc / SR
        alpha = math.sin(w0) / (2.0 * 1.8)
        a0 = 1.0 + alpha
        x = random.uniform(-1.0, 1.0)
        y = (alpha * x - alpha * x2 + 2.0 * math.cos(w0) * y1 - (1.0 - alpha) * y2) / a0
        x2, x1 = x1, x
        y2, y1 = y1, y
        out[i] = y * env * 1.15
    return out

def gen_polaroid_click(pitch=1.0):
    """Soft cute instant-camera / cardstock photo flip tick."""
    dur = 0.075
    n = int(dur * SR)
    out = [0.0] * n
    lp = 0.0
    for i in range(n):
        t = i / SR
        s = (
            random.uniform(-1, 1) * math.exp(-t * 260.0) * 0.48
            + math.sin(2.0 * math.pi * 1350.0 * pitch * t) * math.exp(-t * 190.0) * 0.32
            + math.sin(2.0 * math.pi * 420.0 * pitch * t) * math.exp(-t * 110.0) * 0.40
        )
        lp += 0.48 * (s - lp)
        out[i] = lp * min(1.0, t / 0.0015)
    return out

def gen_washi_peel(dur=0.28):
    """Delicate soft sticky-tape peel / breezy ribbon sweep."""
    n = int(dur * SR)
    out = [0.0] * n
    x1 = x2 = y1 = y2 = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        env = math.sin(u * math.pi) ** 1.4
        fc = 1400.0 + 1600.0 * u
        w0 = 2.0 * math.pi * fc / SR
        alpha = math.sin(w0) / (2.0 * 3.0)
        a0 = 1.0 + alpha
        x = random.uniform(-1.0, 1.0)
        y = (alpha * x - alpha * x2 + 2.0 * math.cos(w0) * y1 - (1.0 - alpha) * y2) / a0
        x2, x1 = x1, x
        y2, y1 = y1, y
        out[i] = y * env * 1.25
    return out

def gen_sticker_pop(f0=520.0, f1=980.0):
    dur = 0.062
    n = int(dur * SR)
    out = [0.0] * n
    ph = 0.0
    for i in range(n):
        u = i / n
        ph += 2.0 * math.pi * (f0 + (f1 - f0) * (1.0 - math.exp(-u * 10.0))) / SR
        out[i] = math.sin(ph) * min(1.0, i / (SR * 0.003)) * math.exp(-u * 9.5)
    return out

def add_simple_reverb(L, R):
    """Gentle cozy bedroom tail reverb (3 soft stereo comb taps)."""
    taps = [(int(SR * 0.072), 0.16, -0.3), (int(SR * 0.135), 0.11, 0.35), (int(SR * 0.215), 0.065, -0.2)]
    outL = L[:]
    outR = R[:]
    for d, g, p in taps:
        for i in range(d, N):
            mono = 0.5 * (L[i - d] + R[i - d])
            outL[i] += mono * g * (1.0 - max(0.0, p))
            outR[i] += mono * g * (1.0 + min(0.0, p))
    return outL, outR

def main():
    os.makedirs(os.path.dirname(OUT_WAV), exist_ok=True)
    L = [0.0] * N
    R = [0.0] * N

    # 1. Dreamy cozy Fmaj7 -> Dm9 -> Bbmaj7 -> C6 -> Fmaj9 felt chord bed
    chords = [
        (0.00, 2.55, [174.61, 220.00, 261.63, 329.63]),  # Fmaj7
        (2.35, 2.40, [146.83, 220.00, 261.63, 329.63]),  # Dm9
        (4.55, 2.35, [233.08, 293.66, 349.23, 440.00]),  # Bbmaj7
        (6.65, 3.35, [174.61, 261.63, 329.63, 392.00]),  # Fmaj9 warm resolve!
    ]
    for st, dur, freqs in chords:
        pad = gen_felt_pad(freqs, dur=dur)
        add_stereo(L, R, st, pad, gain=0.14, pan=0.0)

    # 2. Sweet catchy cute music-box / kalimba melody (F major pentatonic charm!)
    melody = [
        # Intro gentle notes over heart door
        (0.18, 523.25, 0.20, -0.18),  # C5
        (0.50, 659.25, 0.22,  0.12),  # E5
        (1.38, 698.46, 0.24,  0.00),  # F5 (door opens!)
        (1.66, 783.99, 0.22,  0.18),  # G5
        # Cozy flipbook melody (synced to Polaroid beats!)
        (1.85, 880.00, 0.28, -0.15),  # A5
        (2.25, 783.99, 0.24,  0.15),  # G5
        (2.65, 698.46, 0.26, -0.12),  # F5
        (3.05, 659.25, 0.24,  0.18),  # E5
        (3.45, 587.33, 0.25, -0.16),  # D5
        (3.85, 659.25, 0.26,  0.10),  # E5
        (4.12, 783.99, 0.22,  0.22),  # G5
        # Filmstrip gliding moodboard
        (4.45, 880.00, 0.27, -0.20),  # A5
        (4.85, 932.33, 0.24,  0.18),  # Bb5
        (5.25, 880.00, 0.25, -0.12),  # A5
        (5.65, 698.46, 0.25,  0.16),  # F5
        (6.05, 783.99, 0.26,  0.00),  # G5
        # Sparkle ascending harp-arpeggio on "Dinu's Purple Diary" hero reveal!
        (6.62, 523.25, 0.22, -0.35),  # C5
        (6.76, 659.25, 0.24, -0.20),  # E5
        (6.90, 698.46, 0.25, -0.05),  # F5
        (7.04, 880.00, 0.28,  0.12),  # A5
        (7.18, 1046.5, 0.30,  0.28),  # C6
        (7.38, 1318.5, 0.22,  0.38),  # E6 tiny sparkle bell
        # Soft cozy lullaby ending
        (8.05, 880.00, 0.20, -0.15),  # A5
        (8.45, 783.99, 0.18,  0.12),  # G5
        (8.85, 698.46, 0.22,  0.00),  # F5
    ]
    for tm, freq, gn, pn in melody:
        add_stereo(L, R, tm, gen_kalimba_note(freq, dur=1.55, brightness=0.28), gain=gn, pan=pn)

    # Gentle stereo room reverb on music
    L, R = add_simple_reverb(L, R)

    # 3. Barely-audible cozy analog vinyl warmth (-42 dB)
    for i in range(N):
        t = i / SR
        dust = random.uniform(-1, 1) * 0.0022
        if random.random() < 0.00025:
            dust += random.uniform(-0.025, 0.025)
        L[i] += dust
        R[i] += dust * 0.92

    # 4. Tactile ASMR scrapbook foley SFX (dry & intimate on top!)
    add_stereo(L, R, 0.74, gen_wood_knock(), gain=0.34, pan=-0.05)   # knock 1
    add_stereo(L, R, 1.00, gen_wood_knock(), gain=0.30, pan=0.05)    # knock 2
    add_stereo(L, R, 1.32, gen_page_flip(0.42), gain=0.24, pan=0.0)  # diary opens!

    # 6 Polaroid flipbook ticks
    for k, tm in enumerate([1.85, 2.25, 2.65, 3.05, 3.45, 3.85]):
        add_stereo(L, R, tm, gen_polaroid_click(0.94 + k * 0.03), gain=0.17, pan=-0.22)

    # Page turn + washi tape peel into Scene 3
    add_stereo(L, R, 4.30, gen_washi_peel(0.32), gain=0.19, pan=-0.18)
    # Soft paper sweep into Scene 4 hero title
    add_stereo(L, R, 6.42, gen_page_flip(0.34), gain=0.21, pan=0.12)

    # Gentle cute wooden pops as the 6 framing mini-Polaroids settle
    pop_times = [6.65, 6.80, 6.95, 7.08, 7.20, 7.32]
    for k, tm in enumerate(pop_times):
        add_stereo(L, R, tm, gen_sticker_pop(540 + k * 45, 960 + k * 65), gain=0.09, pan=-0.38 + 0.15 * k)

    # Gentle fade-in (0.15s) & cozy fade-out (9.35..10.00s)
    peak = 1e-6
    for i in range(N):
        t = i / SR
        env = min(1.0, t / 0.15) * min(1.0, max(0.0, (DUR - t) / 0.65))
        L[i] *= env
        R[i] *= env
        peak = max(peak, abs(L[i]), abs(R[i]))

    scale = min(1.0, 0.80 / peak)
    out = array.array("h", [0] * (N * 2))
    for i in range(N):
        out[i * 2] = int(max(-1.0, min(1.0, L[i] * scale)) * 32767.0)
        out[i * 2 + 1] = int(max(-1.0, min(1.0, R[i] * scale)) * 32767.0)

    with wave.open(OUT_WAV, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(out.tobytes())
    print(f"Saved {OUT_WAV}: {DUR:.2f}s @ {SR}Hz | peak={20*math.log10(peak*scale):.2f} dBFS")

if __name__ == "__main__":
    main()
