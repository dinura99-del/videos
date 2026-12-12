#!/usr/bin/env python3
"""
Studio Acoustic Sound Design for "Why You Hate Your Recorded Voice" (44.71s @ 48kHz stereo).
Synced to Pure 2D Flat Ceramic/Coral/Teal/Amber scenes:
  - 0.00..3.40s: Full Mia Opener (live voice spectrum + underline swipe)
  - 3.40..8.58s: Scene 1 Voice Memo Scrub & Cringe Spike
  - 8.58..11.85s: Full Mia ("two ways:")
  - 11.85..17.00s: Scene 2 Dual Pathway Split (Air Teal vs Skull Bass Vibration)
  - 17.00..21.15s: Full Mia ("hates that mismatch")
  - 21.15..26.42s: Scene 3 Everyone Else Broadcast ("completely normal")
  - 26.42..29.65s: Full Mia ("naturally boosts deep, warm bass")
  - 29.65..36.12s: Scene 4 Parametric Bass EQ (+12dB swell -> Coral High-Pass slice)
  - 36.12..41.35s: Full Mia Hand Demonstration ("Hold two flat hands...")
  - 41.35..43.00s: Scene 5 Top-Down Hand Shield Isolation
  - 43.00..44.71s: Full Mia Finale ("You will hear that thinner voice.")
"""
import array
import math
import random
import wave

SR = 48000
VOICE_IN = "tmp_voice/voice_clean.wav"
OUT_WAV = "tmp_voice/audio_final.wav"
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


def add_whip_whoosh(L, R, t0, dur=0.22, amp=0.072, pan=0.0, pitch_up=True):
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
        c1 = 0.03 + 0.25 * (sweep ** 1.3)
        c2 = 0.01 + 0.08 * sweep
        noise = random.uniform(-1.0, 1.0)
        lp1 += c1 * (noise - lp1)
        lp2 += c2 * (lp1 - lp2)
        band = (lp1 - lp2) * 1.45
        air_tone = math.sin(2 * math.pi * (210.0 + 440.0 * sweep) * t) * 0.14
        s = (band + air_tone) * env
        L[idx] += s * lg
        R[idx] += s * rg


def add_bubble_pop(L, R, t0, f0=360.0, f1=820.0, amp=0.065, pan=0.0):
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


def add_haptic_tap(L, R, t0, bright=1.0, amp=0.075):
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


def add_telemetry_pip(L, R, t0, freq=1080.0, amp=0.045):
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


def add_bass_resonance(L, R, t0, dur=0.55, f_start=96.0, f_end=64.0, amp=0.11):
    i0 = max(0, int(t0 * SR))
    cnt = int(dur * SR)
    for k in range(cnt):
        idx = i0 + k
        if idx >= len(L):
            break
        t = k / SR
        u = k / max(1, cnt - 1)
        env = math.sin(u * math.pi) ** 1.15 * math.exp(-u * 1.6)
        f = f_start + (f_end - f_start) * u
        s = (math.sin(2 * math.pi * f * t) * 0.78 + math.sin(2 * math.pi * (f * 2.0) * t) * 0.22) * env * amp
        L[idx] += s
        R[idx] += s


def add_sparkle_resolve(L, R, t0, amp=0.062):
    for offset, f1, f2 in [(0.0, 587.33, 1174.66), (0.085, 783.99, 1567.98)]:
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


def add_pluck_note(L, R, t0, freq, amp=0.020, dur=0.38):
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

    # Warm acoustic marimba chord progression (D major / F#m / G major / A)
    chords = [
        (0.0, 11.8, (146.83, 220.00, 293.66)),
        (11.8, 21.1, (164.81, 246.94, 329.63)),
        (21.1, 32.6, (196.00, 246.94, 293.66)),
        (32.6, 45.5, (146.83, 220.00, 261.63)),
    ]

    beat = 60.0 / 108.0
    bt = 0.0
    beat_idx = 0
    while bt < dur_s - 0.12:
        # Dramatic subtle drop on "Your brain hates that mismatch" (17.65..18.45s)
        if not (17.65 <= bt < 18.45):
            b_idx = min(len(env_blocks) - 1, int(bt * SR) // hop)
            duck = 1.0 - min(0.56, env_blocks[b_idx] * 4.2)
            cf = chords[-1][2]
            for c0, c1, freqs in chords:
                if c0 <= bt < c1:
                    cf = freqs
                    break
            note_f = cf[beat_idx % 3]
            add_pluck_note(L, R, bt, note_f, amp=0.020 * duck, dur=0.40)
            if beat_idx % 2 == 0:
                i0 = int(bt * SR)
                kcnt = int(0.11 * SR)
                for k in range(kcnt):
                    idx = i0 + k
                    if idx >= n:
                        break
                    kt = k / SR
                    kenv = math.exp(-kt * 26.0) * min(1.0, kt / 0.003)
                    kf = 80.0 - 36.0 * min(1.0, kt / 0.07)
                    ks = math.sin(2 * math.pi * kf * kt) * kenv * 0.032 * duck
                    L[idx] += ks
                    R[idx] += ks
        bt += beat
        beat_idx += 1

    # Soft warm harmonic studio pad under voice
    for i in range(n):
        t = i / SR
        b_idx = min(len(env_blocks) - 1, i // hop)
        duck = 1.0 - min(0.60, env_blocks[b_idx] * 4.5)
        cf = chords[-1][2]
        for c0, c1, freqs in chords:
            if c0 <= t < c1:
                cf = freqs
                break
        pad = 0.50 * math.sin(2 * math.pi * (cf[0] * 0.5) * t) + 0.30 * math.sin(2 * math.pi * (cf[1] * 0.5) * t)
        end_fade = 1.0 if t < dur_s - 0.6 else max(0.0, (dur_s - t) / 0.6)
        bed = pad * 0.010 * duck * min(1.0, t / 0.45) * end_fade
        L[i] += bed
        R[i] += bed

    # 1) Full Mia Opener (0.00..3.40s) -> Scene 1 Voice Note & Cringe Spike (3.40..8.58s)
    add_telemetry_pip(L, R, 1.92, freq=980, amp=0.040)
    add_whip_whoosh(L, R, 3.34, dur=0.22, amp=0.074, pan=0.0, pitch_up=True)
    add_bubble_pop(L, R, 4.92, f0=360, f1=780, amp=0.062, pan=-0.12)  # voice note playhead start
    add_haptic_tap(L, R, 4.92, bright=1.08, amp=0.068)
    add_whip_whoosh(L, R, 7.36, dur=0.18, amp=0.072, pan=0.0, pitch_up=True)
    add_bass_resonance(L, R, 7.45, dur=0.35, f_start=110, f_end=62, amp=0.105)  # cringe spike drop

    # 2) Full Mia (8.58..11.85s) -> Scene 2 Dual Pathway Split (11.85..17.00s)
    add_whip_whoosh(L, R, 8.52, dur=0.18, amp=0.064, pan=-0.12, pitch_up=False)
    add_telemetry_pip(L, R, 11.02, freq=1120, amp=0.044)
    add_whip_whoosh(L, R, 11.78, dur=0.22, amp=0.074, pan=0.0, pitch_up=True)
    add_bubble_pop(L, R, 12.18, f0=420, f1=900, amp=0.062, pan=0.14)  # air pathway
    add_bass_resonance(L, R, 13.85, dur=0.72, f_start=92, f_end=58, amp=0.125)  # skull vibration
    add_haptic_tap(L, R, 15.55, bright=0.88, amp=0.064)

    # 3) Full Mia Mismatch (17.00..21.15s) -> Scene 3 Everyone Else Broadcast (21.15..26.42s)
    add_whip_whoosh(L, R, 16.94, dur=0.18, amp=0.062, pan=0.0, pitch_up=False)
    add_whip_whoosh(L, R, 21.08, dur=0.22, amp=0.074, pan=0.0, pitch_up=True)
    add_bubble_pop(L, R, 22.15, f0=360, f1=760, amp=0.056, pan=-0.15)
    add_bubble_pop(L, R, 23.45, f0=420, f1=840, amp=0.056, pan=0.15)
    add_sparkle_resolve(L, R, 25.40, amp=0.064)  # "completely normal"

    # 4) Full Mia Bass Boost (26.42..29.65s) -> Scene 4 Parametric EQ Curve (29.65..36.12s)
    add_whip_whoosh(L, R, 26.36, dur=0.18, amp=0.062, pan=0.0, pitch_up=False)
    add_bass_resonance(L, R, 28.10, dur=0.55, f_start=88, f_end=56, amp=0.110)  # warm bass boost preview
    add_whip_whoosh(L, R, 29.58, dur=0.22, amp=0.074, pan=0.0, pitch_up=True)
    add_bass_resonance(L, R, 30.15, dur=0.75, f_start=96, f_end=60, amp=0.125)  # +12dB EQ curve swell
    add_whip_whoosh(L, R, 33.90, dur=0.28, amp=0.082, pan=0.0, pitch_up=True)   # high-pass filter slice!
    add_haptic_tap(L, R, 34.80, bright=1.24, amp=0.076)
    add_telemetry_pip(L, R, 35.10, freq=1320, amp=0.052)

    # 5) Full Mia Hand Test (36.12..41.35s) -> Scene 5 Hand Shield Isolation (41.35..43.00s) -> Finale (43.00..44.71s)
    add_whip_whoosh(L, R, 36.06, dur=0.18, amp=0.064, pan=0.0, pitch_up=False)
    add_haptic_tap(L, R, 38.25, bright=1.10, amp=0.058)  # two flat hands raised
    add_whip_whoosh(L, R, 41.28, dur=0.20, amp=0.070, pan=0.0, pitch_up=True)
    add_bubble_pop(L, R, 41.60, f0=420, f1=880, amp=0.058, pan=0.0)
    add_whip_whoosh(L, R, 42.94, dur=0.20, amp=0.066, pan=0.0, pitch_up=False)
    add_sparkle_resolve(L, R, 43.82, amp=0.058)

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
