#!/usr/bin/env python3
"""
Synthesizes crisp, topic-matched acoustic foley SFX + subtle dark-minimal pulse bed
for Mia's AI Keystroke / Password Hacking vertical video (49.333s @ 48kHz stereo).
No cheesy loud sine-piano — purely physical-modeled clicks, mechanical keystrokes,
bandpass stereo air whooshes, upward bubble pops, scanner ticks, and biometric chime.
"""

import array
import math
import random
import wave

SR = 48000
VOICE_WAV = "tmp_keystroke50/voice_clean.wav"
OUT_WAV = "tmp_keystroke50/master_mix.wav"

rng = random.Random(4207)


def load_stereo_wav(path: str):
    with wave.open(path, "rb") as wf:
        assert wf.getframerate() == SR, f"Expected {SR}Hz, got {wf.getframerate()}"
        assert wf.getnchannels() == 2, f"Expected stereo, got {wf.getnchannels()}"
        raw = wf.readframes(wf.getnframes())
    data = array.array("h", raw)
    n = len(data) // 2
    left = [data[2 * i] / 32768.0 for i in range(n)]
    right = [data[2 * i + 1] / 32768.0 for i in range(n)]
    return left, right, n


def add_mono(buf_l, buf_r, start_s: float, samples, gain: float = 1.0, pan: float = 0.0):
    """Equal-power pan (-1 left .. +1 right)."""
    idx0 = int(start_s * SR)
    n_total = len(buf_l)
    angle = (pan + 1.0) * 0.25 * math.pi
    gl = math.cos(angle) * gain
    gr = math.sin(angle) * gain
    for i, s in enumerate(samples):
        j = idx0 + i
        if 0 <= j < n_total:
            buf_l[j] += s * gl
            buf_r[j] += s * gr


def svf_bandpass(samples, freq_fn, q: float = 2.5):
    """2-pole Chamberlin state-variable bandpass filter."""
    out = [0.0] * len(samples)
    low = 0.0
    band = 0.0
    inv_sr = 1.0 / SR
    for i, x in enumerate(samples):
        fc = max(60.0, min(14000.0, freq_fn(i * inv_sr)))
        f = 2.0 * math.sin(math.pi * fc * inv_sr)
        f = min(f, 0.92)
        low += f * band
        high = x - low - band / q
        band += f * high
        out[i] = band
    return out


def make_mech_keystroke(pitch_hz: float = 2400.0, dur_s: float = 0.048):
    """Realistic tactile mechanical keyboard click (switch snap + housing thock + keycap ring)."""
    n = int(dur_s * SR)
    noise = [rng.uniform(-1.0, 1.0) for _ in range(n)]
    # High crisp switch snap filtered around pitch_hz
    snap = svf_bandpass(noise, lambda t: pitch_hz * (1.0 - 0.18 * (t / dur_s)), q=3.8)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        # Tactile click transient (1.8ms attack/decay)
        env_snap = math.exp(-t / 0.0038)
        # Bottom-out housing thock (delayed ~7ms, lower woody resonance)
        t_thock = t - 0.007
        thock = 0.0
        if t_thock > 0.0:
            thock = (
                math.sin(2.0 * math.pi * (240.0 + pitch_hz * 0.04) * t_thock)
                * math.exp(-t_thock / 0.0085)
                * 0.55
            )
        # Subtle metallic leaf ping
        ping = math.sin(2.0 * math.pi * (pitch_hz * 1.45) * t) * math.exp(-t / 0.0022) * 0.22
        out[i] = snap[i] * env_snap * 1.9 + thock + ping
    return out


def make_ui_click(fc: float = 3400.0):
    """Ultra-crisp 10ms mouse/UI micro-tick."""
    n = int(0.014 * SR)
    noise = [rng.uniform(-1.0, 1.0) for _ in range(n)]
    bp = svf_bandpass(noise, lambda t: fc, q=3.2)
    return [bp[i] * math.exp(-(i / SR) / 0.0020) * 1.6 for i in range(n)]


def make_bubble_pop(f0: float = 420.0, f1: float = 1120.0, dur_s: float = 0.042):
    """Clean upward pitch-swept pop for graphics & numbers appearing."""
    n = int(dur_s * SR)
    out = [0.0] * n
    phase = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur_s
        freq = f0 + (f1 - f0) * (u ** 0.72)
        phase += 2.0 * math.pi * freq / SR
        env = math.sin(math.pi * min(1.0, u / 0.18) * 0.5) * math.exp(-t / 0.011)
        out[i] = math.sin(phase) * env
    return out


def make_air_whoosh(dur_s: float = 0.26, f_lo: float = 280.0, f_hi: float = 2100.0, direction: int = 1):
    """Smooth stereo-ready bandpass air whoosh for clean cutaway transitions."""
    n = int(dur_s * SR)
    noise = [rng.uniform(-1.0, 1.0) for _ in range(n)]

    def f_fn(t):
        u = t / dur_s
        if direction >= 0:
            s = math.sin(math.pi * u) ** 1.3
            return f_lo + (f_hi - f_lo) * s
        return f_hi - (f_hi - f_lo) * (u ** 0.85)

    bp = svf_bandpass(noise, f_fn, q=1.7)
    out = [0.0] * n
    for i in range(n):
        u = i / n
        env = (math.sin(math.pi * u) ** 1.65)
        out[i] = bp[i] * env * 1.35
    return out


def make_sub_hit(f0: float = 105.0, f1: float = 42.0, dur_s: float = 0.24):
    """Tight low-end impact drop for key stat reveals (95%, 93%)."""
    n = int(dur_s * SR)
    out = [0.0] * n
    phase = 0.0
    for i in range(n):
        t = i / SR
        freq = f1 + (f0 - f1) * math.exp(-t / 0.035)
        phase += 2.0 * math.pi * freq / SR
        env = min(1.0, t / 0.004) * math.exp(-t / 0.075)
        out[i] = math.sin(phase) * env
    return out


def make_marker_slash(dur_s: float = 0.14):
    """High-freq crisp pen/underline swish."""
    n = int(dur_s * SR)
    noise = [rng.uniform(-1.0, 1.0) for _ in range(n)]
    bp = svf_bandpass(noise, lambda t: 2800.0 + 3600.0 * (t / dur_s), q=4.0)
    return [bp[i] * (math.sin(math.pi * (i / n)) ** 1.3) * 1.1 for i in range(n)]


def make_acoustic_ping(freq_hz: float = 1320.0, dur_s: float = 0.22):
    """Pure harmonic glass/radar ping for key signature rings & decoded letters."""
    n = int(dur_s * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.0025) * math.exp(-t / 0.052)
        s = math.sin(2.0 * math.pi * freq_hz * t) * 0.72 + math.sin(2.0 * math.pi * freq_hz * 2.0 * t) * 0.22
        out[i] = s * env
    return out


def make_biometric_chime(dur_s: float = 0.42):
    """Clean two-tone verified chime (F#5 -> B5) for fingerprint unlock."""
    n = int(dur_s * SR)
    out = [0.0] * n
    notes = [(0.0, 739.99, 0.09), (0.085, 987.77, 0.14)]
    for i in range(n):
        t = i / SR
        val = 0.0
        for t0, f, tau in notes:
            dt = t - t0
            if dt >= 0.0:
                env = min(1.0, dt / 0.003) * math.exp(-dt / tau)
                val += (math.sin(2.0 * math.pi * f * dt) * 0.75 + math.sin(2.0 * math.pi * f * 2.0 * dt) * 0.18) * env
        out[i] = val
    return out


def make_mute_toggle(dur_s: float = 0.11):
    """Crisp descending dual-click for microphone mute toggle."""
    n = int(dur_s * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        val = 0.0
        if t < 0.045:
            val += math.sin(2.0 * math.pi * 880.0 * t) * math.exp(-t / 0.009) * 0.55
        dt = t - 0.042
        if dt >= 0.0:
            val += math.sin(2.0 * math.pi * 520.0 * dt) * math.exp(-dt / 0.016) * 0.75
        out[i] = val
    return out


def main():
    v_l, v_r, n_samples = load_stereo_wav(VOICE_WAV)
    dur = n_samples / SR
    print(f"Loaded voice: {n_samples} samples ({dur:.3f}s)")

    sfx_l = [0.0] * n_samples
    sfx_r = [0.0] * n_samples

    # 1. Subtle dark-minimal ambient pulse bed (very quiet: ~ -29 dB, glues C2 floor seamlessly)
    # Soft warm F#m/D drone + gentle 108 BPM side-tick (filtered, zero piercing piano/synth)
    beat_s = 60.0 / 108.0
    chords = [
        (0.0,    [92.50, 138.59, 220.00]),   # F#m low warm
        (11.167, [73.42, 110.00, 185.00]),   # Dmaj7
        (21.917, [82.41, 123.47, 196.00]),   # Em/A
        (34.917, [92.50, 138.59, 220.00]),   # F#m resolve
    ]
    bed_l = [0.0] * n_samples
    bed_r = [0.0] * n_samples
    for i in range(n_samples):
        t = i / SR
        freqs = chords[0][1]
        for ct, cf in chords:
            if t >= ct:
                freqs = cf
        breath = 0.72 + 0.28 * math.sin(2.0 * math.pi * 0.22 * t)
        env = min(1.0, t / 0.45) * min(1.0, max(0.0, (dur - t) / 0.75))
        sl = (
            math.sin(2.0 * math.pi * freqs[0] * t) * 0.55
            + math.sin(2.0 * math.pi * (freqs[1] * 0.998) * t) * 0.28
            + math.sin(2.0 * math.pi * (freqs[2] * 1.002) * t) * 0.14
        )
        sr_v = (
            math.sin(2.0 * math.pi * freqs[0] * t) * 0.55
            + math.sin(2.0 * math.pi * (freqs[1] * 1.002) * t) * 0.28
            + math.sin(2.0 * math.pi * (freqs[2] * 0.998) * t) * 0.14
        )
        bt = t % beat_s
        pulse = math.exp(-bt / 0.12) * 0.28 * math.sin(2.0 * math.pi * (freqs[0] * 0.5) * bt)
        gain = 0.026 * breath * env
        bed_l[i] = (sl + pulse) * gain
        bed_r[i] = (sr_v + pulse) * gain

    # ── HOOK (0.0 - 5.8s): Floating password cracking synced to keystrokes ───
    add_mono(sfx_l, sfx_r, 0.10, make_ui_click(3600), gain=0.22, pan=0.0)
    pw_times = [1.35, 1.56, 1.77, 1.98, 2.20, 2.41, 2.63, 2.84]
    pw_pitches = [2250, 2680, 2050, 2940, 2410, 3120, 2190, 2780]
    for idx, (pt, pf) in enumerate(zip(pw_times, pw_pitches)):
        add_mono(sfx_l, sfx_r, pt, make_mech_keystroke(pf), gain=0.27, pan=-0.35 + 0.10 * idx)
    add_mono(sfx_l, sfx_r, 3.05, make_acoustic_ping(1480, 0.18), gain=0.14, pan=0.1)

    # ── CUTAWAY 1 (6.35 - 9.95s): 95% Accuracy — Smartphone Mic ─────────────
    add_mono(sfx_l, sfx_r, 6.22, make_air_whoosh(0.24, 260, 1950, 1), gain=0.22, pan=-0.2)
    add_mono(sfx_l, sfx_r, 6.36, make_sub_hit(108, 44, 0.25), gain=0.28, pan=0.0)
    for k in range(8):
        add_mono(sfx_l, sfx_r, 6.45 + k * 0.085, make_ui_click(3000 + k * 140), gain=0.09, pan=-0.1 + k * 0.03)
    add_mono(sfx_l, sfx_r, 7.20, make_bubble_pop(520, 1280, 0.045), gain=0.20, pan=0.0)
    add_mono(sfx_l, sfx_r, 7.95, make_acoustic_ping(1180, 0.20), gain=0.10, pan=-0.18)
    add_mono(sfx_l, sfx_r, 8.75, make_acoustic_ping(1380, 0.20), gain=0.11, pan=0.18)
    add_mono(sfx_l, sfx_r, 9.79, make_air_whoosh(0.22, 300, 1750, -1), gain=0.18, pan=0.15)

    # ── CLIP 1 -> CLIP 2 TRANSITION (11.167s): Whip-zoom + stereo whoosh ────
    add_mono(sfx_l, sfx_r, 11.00, make_air_whoosh(0.30, 240, 2400, 1), gain=0.28, pan=-0.25)
    add_mono(sfx_l, sfx_r, 11.16, make_sub_hit(115, 48, 0.18), gain=0.22, pan=0.0)
    add_mono(sfx_l, sfx_r, 11.17, make_ui_click(3600), gain=0.16, pan=0.20)

    # ── CUTAWAY 2 (12.40 - 15.20s): 93% Zoom Call ───────────────────────────
    add_mono(sfx_l, sfx_r, 12.26, make_air_whoosh(0.22, 320, 2150, 1), gain=0.22, pan=0.2)
    add_mono(sfx_l, sfx_r, 12.41, make_sub_hit(100, 42, 0.22), gain=0.25, pan=0.0)
    add_mono(sfx_l, sfx_r, 12.95, make_bubble_pop(480, 1180, 0.042), gain=0.19, pan=0.0)
    add_mono(sfx_l, sfx_r, 13.95, make_ui_click(3500), gain=0.14, pan=-0.12)
    add_mono(sfx_l, sfx_r, 15.04, make_air_whoosh(0.22, 280, 1750, -1), gain=0.18, pan=-0.15)

    add_mono(sfx_l, sfx_r, 15.42, make_marker_slash(0.16), gain=0.20, pan=0.0)

    # ── CUTAWAY 3 (16.50 - 21.92s): Keyboard (bridges cleanly into Clip 3!) ─
    add_mono(sfx_l, sfx_r, 16.38, make_air_whoosh(0.22, 260, 1900, 1), gain=0.20, pan=-0.15)
    key_events = [
        (16.78, 1950, -0.45),
        (17.36, 2320, -0.20),
        (17.94, 2760,  0.15),
        (18.52, 3180,  0.42),
        (19.18, 2140, -0.32),
        (19.78, 2580,  0.05),
        (20.38, 2980,  0.30),
    ]
    for kt, kf, kp in key_events:
        add_mono(sfx_l, sfx_r, kt, make_mech_keystroke(kf, 0.055), gain=0.34, pan=kp)
        add_mono(sfx_l, sfx_r, kt + 0.015, make_acoustic_ping(kf * 0.48, 0.19), gain=0.11, pan=kp)

    # ── CLIP 2 -> CLIP 3 TRANSITION (21.917s): Aperture exit whoosh ─────────
    add_mono(sfx_l, sfx_r, 21.74, make_air_whoosh(0.28, 280, 2200, -1), gain=0.26, pan=0.2)
    add_mono(sfx_l, sfx_r, 21.91, make_sub_hit(98, 44, 0.18), gain=0.19, pan=0.0)

    # A-roll clicks hint at "between those clicks"
    add_mono(sfx_l, sfx_r, 24.18, make_mech_keystroke(2450), gain=0.22, pan=-0.15)
    add_mono(sfx_l, sfx_r, 24.38, make_mech_keystroke(2820), gain=0.22, pan=0.15)

    # ── CUTAWAY 4 (25.30 - 29.50s): Spectrogram -> Pattern Decode ───────────
    add_mono(sfx_l, sfx_r, 25.18, make_air_whoosh(0.24, 300, 2300, 1), gain=0.22, pan=0.0)
    add_mono(sfx_l, sfx_r, 25.32, make_sub_hit(98, 42, 0.22), gain=0.22, pan=0.0)
    decode_times = [26.05, 26.52, 26.98, 27.45, 27.92, 28.38]
    decode_freqs = [1046.5, 1174.7, 1318.5, 1480.0, 1568.0, 1760.0]
    for idx, (dt, df) in enumerate(zip(decode_times, decode_freqs)):
        pan = -0.35 + 0.14 * idx
        add_mono(sfx_l, sfx_r, dt, make_ui_click(3800), gain=0.16, pan=pan)
        add_mono(sfx_l, sfx_r, dt + 0.01, make_acoustic_ping(df, 0.18), gain=0.13, pan=pan)
    add_mono(sfx_l, sfx_r, 29.34, make_air_whoosh(0.22, 260, 1800, -1), gain=0.18, pan=-0.1)

    add_mono(sfx_l, sfx_r, 30.35, make_bubble_pop(380, 920, 0.04), gain=0.15, pan=-0.25)

    # ── CLIP 3 -> CLIP 4 TRANSITION (34.917s): Diagonal shutter + zoom whoosh
    add_mono(sfx_l, sfx_r, 34.74, make_air_whoosh(0.30, 260, 2500, 1), gain=0.28, pan=0.25)
    add_mono(sfx_l, sfx_r, 34.91, make_sub_hit(112, 46, 0.20), gain=0.23, pan=0.0)
    add_mono(sfx_l, sfx_r, 34.93, make_marker_slash(0.14), gain=0.18, pan=-0.15)

    # ── CUTAWAY 5 (38.00 - 42.30s): Password Manager + Fingerprint Login ────
    add_mono(sfx_l, sfx_r, 37.88, make_air_whoosh(0.22, 280, 1950, 1), gain=0.20, pan=0.15)
    add_mono(sfx_l, sfx_r, 38.25, make_bubble_pop(460, 1080, 0.042), gain=0.18, pan=-0.15)
    add_mono(sfx_l, sfx_r, 39.25, make_ui_click(4100), gain=0.20, pan=0.0)
    add_mono(sfx_l, sfx_r, 40.12, make_marker_slash(0.14), gain=0.16, pan=0.0)
    add_mono(sfx_l, sfx_r, 41.22, make_biometric_chime(0.42), gain=0.22, pan=0.0)
    add_mono(sfx_l, sfx_r, 42.14, make_air_whoosh(0.22, 260, 1750, -1), gain=0.18, pan=-0.15)

    # ── Floating MIC MUTE toggle + closing CTA pop ──────────────────────────
    add_mono(sfx_l, sfx_r, 44.68, make_bubble_pop(440, 980, 0.038), gain=0.16, pan=0.0)
    add_mono(sfx_l, sfx_r, 45.18, make_mute_toggle(0.11), gain=0.28, pan=0.0)
    add_mono(sfx_l, sfx_r, 48.48, make_bubble_pop(540, 1340, 0.04), gain=0.18, pan=0.0)

    # Soft-clip master sum to -1.0 dBTP (0.891)
    out = array.array("h", [0] * (n_samples * 2))
    peak = 0.0
    for i in range(n_samples):
        l = v_l[i] * 0.94 + bed_l[i] + sfx_l[i]
        r = v_r[i] * 0.94 + bed_r[i] + sfx_r[i]
        # Gentle tanh safety ceiling above 0.82
        if abs(l) > 0.82:
            l = math.copysign(0.82 + 0.08 * math.tanh((abs(l) - 0.82) / 0.12), l)
        if abs(r) > 0.82:
            r = math.copysign(0.82 + 0.08 * math.tanh((abs(r) - 0.82) / 0.12), r)
        peak = max(peak, abs(l), abs(r))
        out[2 * i] = max(-32767, min(32767, int(l * 32767)))
        out[2 * i + 1] = max(-32767, min(32767, int(r * 32767)))

    with wave.open(OUT_WAV, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(out.tobytes())

    peak_db = 20.0 * math.log10(max(peak, 1e-6))
    print(f"Wrote {OUT_WAV} | peak={peak:.3f} ({peak_db:.2f} dBFS)")


if __name__ == "__main__":
    main()
