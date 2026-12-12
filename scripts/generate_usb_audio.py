#!/usr/bin/env python3
"""
Fresh documentary/editorial foley SFX + subtle warm studio pulse mix for the
redesigned Airport USB Security reel (47.2917s @ 48kHz stereo).
Matched to: iOS notification ping, newspaper highlight marker sweep, floating
file tile pops, optical loupe snap, cascading phone alerts, split-wipe whooshes,
wall-outlet snap, and physical data-particle bounce ticks.
"""
import wave
import array
import math
import random

SR = 48000
VOICE_IN = "tmp_usb/voice_clean.wav"
OUT_WAV = "tmp_usb/audio_final.wav"

random.seed(108)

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
    peak = max(max(abs(x) for x in L), max(abs(x) for x in R), 1e-6)
    ceil = 0.84
    scale = (ceil / peak) if peak > ceil else 1.0
    for i in range(n):
        lv = L[i] * scale
        rv = R[i] * scale
        if peak > ceil:
            lv = math.tanh(lv * 1.04) / math.tanh(1.04)
            rv = math.tanh(rv * 1.04) / math.tanh(1.04)
        out[i * 2] = int(max(-1.0, min(1.0, lv)) * 32767.0)
        out[i * 2 + 1] = int(max(-1.0, min(1.0, rv)) * 32767.0)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(out.tobytes())
    print(f"Saved {path}: {n/SR:.4f}s | raw peak={20*math.log10(peak):.2f} dBFS | ceil={20*math.log10(min(peak,ceil)):.2f} dBFS")

def add_mono(L, R, t_sec, samples, gain=1.0, pan=0.0):
    idx0 = int(t_sec * SR)
    n = len(L)
    gl = gain * math.cos((pan + 1.0) * math.pi * 0.25) * 1.15
    gr = gain * math.sin((pan + 1.0) * math.pi * 0.25) * 1.15
    for i, s in enumerate(samples):
        j = idx0 + i
        if 0 <= j < n:
            L[j] += s * gl
            R[j] += s * gr

def gen_whoosh(dur=0.25, f0=300.0, f1=2100.0, q=2.3):
    n = int(dur * SR)
    out = [0.0] * n
    x1 = x2 = y1 = y2 = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        env = math.sin(u * math.pi) ** 1.55
        fc = f0 * ((f1 / f0) ** (u ** 0.88))
        w0 = 2.0 * math.pi * min(fc, SR * 0.42) / SR
        alpha = math.sin(w0) / (2.0 * q)
        a0 = 1.0 + alpha
        x = random.uniform(-1.0, 1.0)
        y = (alpha * x - alpha * x2 + 2.0 * math.cos(w0) * y1 - (1.0 - alpha) * y2) / a0
        x2, x1 = x1, x
        y2, y1 = y1, y
        out[i] = y * env * 1.35
    return out

def gen_marker_swipe(dur=0.34):
    """Tactile felt-tip highlighter sweep across newspaper print."""
    n = int(dur * SR)
    out = [0.0] * n
    x1 = x2 = y1 = y2 = 0.0
    for i in range(n):
        u = i / max(1, n - 1)
        env = (min(1.0, u / 0.12) * min(1.0, (1.0 - u) / 0.18)) ** 0.8
        fc = 2100.0 + 950.0 * math.sin(u * math.pi) + 220.0 * math.sin(u * 29.0)
        w0 = 2.0 * math.pi * fc / SR
        alpha = math.sin(w0) / (2.0 * 3.8)
        a0 = 1.0 + alpha
        x = random.uniform(-1.0, 1.0)
        y = (alpha * x - alpha * x2 + 2.0 * math.cos(w0) * y1 - (1.0 - alpha) * y2) / a0
        x2, x1 = x1, x
        y2, y1 = y1, y
        out[i] = y * env * 1.5
    return out

def gen_paper_snap(dur=0.14):
    """Crisp editorial press-clipping drop / cardstock tap."""
    n = int(dur * SR)
    out = [0.0] * n
    y1 = 0.0
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 48.0)
        raw = random.uniform(-1.0, 1.0) * math.exp(-t * 85.0) * 0.7 + math.sin(2*math.pi*190*t) * math.exp(-t * 55.0) * 0.55
        y1 = 0.45 * raw + 0.55 * y1
        out[i] = y1 * env
    return out

def gen_phone_alert(f1=880.0, f2=1174.66, dur=0.22):
    """Clean modern smartphone notification tri-harmonic double-ping."""
    n = int(dur * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        s = math.sin(2*math.pi*f1*t) * math.exp(-t*22.0) * min(1.0, t/0.004) * 0.65
        dt = t - 0.068
        if dt >= 0:
            s += (math.sin(2*math.pi*f2*dt)*0.72 + math.sin(2*math.pi*f2*2.0*dt)*0.12) * math.exp(-dt*18.0) * min(1.0, dt/0.004)
        out[i] = s
    return out

def gen_sub(dur=0.21, f0=112.0, f1=44.0):
    n = int(dur * SR)
    out = [0.0] * n
    ph = 0.0
    for i in range(n):
        u = i / n
        f = f1 + (f0 - f1) * math.exp(-u * 13.0)
        ph += 2.0 * math.pi * f / SR
        out[i] = math.sin(ph) * min(1.0, i / (SR * 0.005)) * math.exp(-u * 9.0)
    return out

def gen_pop(f0=460.0, f1=940.0, dur=0.068):
    n = int(dur * SR)
    out = [0.0] * n
    ph = 0.0
    for i in range(n):
        u = i / n
        ph += 2.0 * math.pi * (f0 + (f1 - f0) * (1.0 - math.exp(-u * 10.0))) / SR
        out[i] = math.sin(ph) * min(1.0, i / (SR * 0.0035)) * math.exp(-u * 9.2)
    return out

def gen_plug_click(heavy=False):
    dur = 0.14 if heavy else 0.095
    n = int(dur * SR)
    out = [0.0] * n
    t_s = 0.028 if heavy else 0.020
    lp = 0.0
    for i in range(n):
        t = i / SR
        s = 0.0
        if t < 0.022:
            s += (random.uniform(-1, 1)*0.5 + math.sin(2*math.pi*2400*t)*0.25) * math.exp(-t*200.0) * 0.45
        dt = t - t_s
        if dt >= 0:
            s += (
                math.sin(2*math.pi*(158 if heavy else 290)*dt) * math.exp(-dt*68.0) * (0.95 if heavy else 0.65)
                + math.sin(2*math.pi*(1850 if heavy else 3100)*dt) * math.exp(-dt*220.0) * 0.34
                + random.uniform(-1, 1) * math.exp(-dt*300.0) * 0.58
            ) * math.exp(-dt*(90.0 if heavy else 145.0))
        lp += 0.44 * (s - lp)
        out[i] = lp * 1.15
    return out

def gen_camera_shutter(dur=0.09):
    """Crisp tactile camera shutter / optical loupe click."""
    n = int(dur * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        c1 = random.uniform(-1, 1) * math.exp(-t * 280.0) * 0.65 + math.sin(2*math.pi*1650*t)*math.exp(-t*220.0)*0.4
        dt = t - 0.032
        c2 = (random.uniform(-1, 1) * math.exp(-dt * 320.0) * 0.55 + math.sin(2*math.pi*2200*dt)*math.exp(-dt*260.0)*0.32) if dt >= 0 else 0.0
        out[i] = c1 + c2
    return out

def gen_bounce_tick(freq=680.0):
    dur = 0.055
    n = int(dur * SR)
    out = [0.0] * n
    ph = 0.0
    for i in range(n):
        u = i / n
        f = freq * (1.0 - 0.42 * u)
        ph += 2.0 * math.pi * f / SR
        out[i] = math.sin(ph) * min(1.0, i / (SR * 0.002)) * math.exp(-u * 11.0)
    return out

def gen_resolve_chord(dur=0.52):
    n = int(dur * SR)
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        a = min(1.0, t / 0.010)
        s = (
            math.sin(2*math.pi*523.25*t) * math.exp(-t*7.2) * 0.42
            + math.sin(2*math.pi*659.25*t) * math.exp(-t*6.5) * 0.36
            + math.sin(2*math.pi*783.99*t) * math.exp(-t*5.8) * 0.34
        ) * a
        out[i] = s
    return out

def add_editorial_bed(L, R, n):
    """Very quiet (-30 dB) smooth atmospheric documentary groove — no cheesy piano."""
    bpm = 104.0
    beat = 60.0 / bpm
    for i in range(n):
        t = i / SR
        master = min(1.0, t / 0.7) * min(1.0, (n / SR - t) / 1.0)
        if t < 19.167:
            root, fifth, warm = 61.74, 92.50, 185.0   # B1 minor-air feel
        elif t < 28.792:
            root, fifth, warm = 55.00, 82.41, 164.81  # A1 tension
        else:
            root, fifth, warm = 73.42, 110.00, 220.00 # D2 crisp optimistic lift
        swell = 0.62 + 0.38 * math.sin(2.0 * math.pi * t / (beat * 6.0))
        pad = (
            math.sin(2*math.pi*root*t) * 0.50
            + math.sin(2*math.pi*fifth*t + 0.3) * 0.24
            + math.sin(2*math.pi*warm*t) * 0.09 * swell
        )
        bp = (t % beat) / beat
        soft_tick = math.exp(-bp * 6.5) * 0.18 * math.sin(2*math.pi*root*2.0*t)
        w = 0.0155 * master
        L[i] += (pad + soft_tick) * w * (1.0 + 0.09 * math.cos(t * 0.7))
        R[i] += (pad + soft_tick) * w * (1.0 - 0.09 * math.cos(t * 0.7))

def main():
    L, R, n = load_stereo_wav(VOICE_IN)
    add_editorial_bed(L, R, n)

    # 1. Opening iris & iOS "Trust This Computer?" alert banner
    add_mono(L, R, 0.04, gen_sub(0.18, 120, 48), gain=0.16)
    add_mono(L, R, 0.56, gen_phone_alert(987.77, 1318.51, 0.24), gain=0.14, pan=0.05)  # Trust This Computer?
    add_mono(L, R, 3.12, gen_whoosh(0.18, 1400, 420, 2.2), gain=0.11, pan=0.0)         # Banner swipe away

    # 2. Beat 1 (4.45..7.15s): 55/45 Split-Screen FBI Press Clipping
    add_mono(L, R, 4.35, gen_whoosh(0.22, 280, 1650, 2.2), gain=0.16, pan=-0.2)
    add_mono(L, R, 4.48, gen_paper_snap(), gain=0.22, pan=0.0)
    add_mono(L, R, 4.92, gen_marker_swipe(0.38), gain=0.19, pan=-0.18)                 # highlighter 1
    add_mono(L, R, 5.88, gen_marker_swipe(0.36), gain=0.18, pan=0.18)                  # highlighter 2
    add_mono(L, R, 7.04, gen_whoosh(0.20, 1500, 320, 2.2), gain=0.15, pan=0.2)

    # Clip Join 1 (9.583s) — smooth zoom push
    add_mono(L, R, 9.46, gen_whoosh(0.24, 280, 2100, 2.2), gain=0.20, pan=-0.25)
    add_mono(L, R, 9.58, gen_sub(0.20, 114, 44), gain=0.17)
    add_mono(L, R, 10.52, gen_pop(420, 760), gain=0.10, pan=-0.1)

    # 3. Beat 2 (12.85..17.45s): Live Floating Dual-Stream Ribbons over dimmed Mia
    add_mono(L, R, 12.78, gen_whoosh(0.26, 260, 1400, 2.1), gain=0.15, pan=0.0)
    add_mono(L, R, 13.38, gen_pop(520, 1020), gain=0.12, pan=-0.28)                    # Power ribbon
    add_mono(L, R, 14.88, gen_pop(620, 1180), gain=0.11, pan=-0.30)                    # Photos tile
    add_mono(L, R, 15.52, gen_pop(680, 1280), gain=0.11, pan=0.0)                      # Passwords tile
    add_mono(L, R, 16.18, gen_pop(740, 1380), gain=0.11, pan=0.30)                     # Messages tile
    add_mono(L, R, 17.32, gen_whoosh(0.22, 1550, 340, 2.2), gain=0.14, pan=0.18)

    # Clip Join 2 (19.167s)
    add_mono(L, R, 19.04, gen_whoosh(0.24, 300, 2250, 2.2), gain=0.20, pan=0.25)
    add_mono(L, R, 19.17, gen_sub(0.20, 112, 42), gain=0.17)

    # 4. Beat 3 (20.45..23.40s): Magnifying Loupe x12 Zoom + Live PiP Mia
    add_mono(L, R, 20.38, gen_camera_shutter(), gain=0.22, pan=0.0)
    add_mono(L, R, 20.85, gen_whoosh(0.28, 340, 1280, 2.6), gain=0.13, pan=0.0)        # lens magnify
    add_mono(L, R, 21.55, gen_pop(540, 880), gain=0.09, pan=0.0)                       # chip tag
    add_mono(L, R, 23.26, gen_whoosh(0.18, 1400, 380, 2.2), gain=0.14, pan=-0.18)

    # "The second you plug in" (24.20s)
    add_mono(L, R, 24.20, gen_plug_click(heavy=True), gain=0.28, pan=0.0)

    # 5. Beat 4 (24.95..27.15s): Kinetic Serif + Cascading Phone Lock-Screen Alerts
    add_mono(L, R, 24.88, gen_camera_shutter(), gain=0.19, pan=-0.1)
    add_mono(L, R, 25.14, gen_phone_alert(784.0, 987.77, 0.19), gain=0.13, pan=-0.2)   # Installing profile...
    add_mono(L, R, 25.68, gen_phone_alert(698.46, 880.0, 0.19), gain=0.14, pan=0.15)   # Bank app accessed
    add_mono(L, R, 26.26, gen_phone_alert(587.33, 440.0, 0.24), gain=0.16, pan=0.0)    # Device locked!
    add_mono(L, R, 27.02, gen_whoosh(0.20, 1550, 340, 2.2), gain=0.14, pan=0.2)

    # Clip Join 3 (28.792s) — bright optimistic flash push
    add_mono(L, R, 28.68, gen_whoosh(0.24, 380, 2600, 2.1), gain=0.19, pan=-0.2)
    add_mono(L, R, 28.79, gen_camera_shutter(), gain=0.14, pan=0.0)
    add_mono(L, R, 30.35, gen_pop(560, 1080), gain=0.10, pan=0.12)

    # 6. Beat 5 (31.85..34.85s): Vertical 50/50 DON'T vs DO THIS Split Wipe
    add_mono(L, R, 31.76, gen_whoosh(0.22, 320, 1900, 2.2), gain=0.16, pan=0.2)
    add_mono(L, R, 32.86, gen_plug_click(heavy=True), gain=0.26, pan=0.15)             # adapter plug in
    add_mono(L, R, 33.04, gen_resolve_chord(0.46), gain=0.12, pan=0.1)
    add_mono(L, R, 34.72, gen_whoosh(0.20, 1550, 340, 2.2), gain=0.14, pan=-0.18)

    # Clip Join 4 (37.750s)
    add_mono(L, R, 37.64, gen_whoosh(0.22, 320, 2100, 2.2), gain=0.18, pan=0.22)
    add_mono(L, R, 37.75, gen_sub(0.18, 118, 48), gain=0.15)

    # 7. Beat 6 (38.05..42.35s): Reverse Split-Screen (Mia TOP, 4-Lane River BOTTOM)
    add_mono(L, R, 38.00, gen_paper_snap(), gain=0.16, pan=0.0)
    add_mono(L, R, 38.42, gen_plug_click(heavy=False), gain=0.22, pan=0.0)             # dongle snaps onto cable
    for k in range(5):
        add_mono(L, R, 38.68 + k * 0.24, gen_bounce_tick(660 + (k % 2) * 90), gain=0.085, pan=-0.12)
    add_mono(L, R, 40.38, gen_resolve_chord(0.50), gain=0.13, pan=0.0)                 # 100% power only!
    add_mono(L, R, 42.22, gen_whoosh(0.22, 1450, 320, 2.2), gain=0.15, pan=0.15)

    # 8. Closing Interactive Poll Card
    add_mono(L, R, 43.30, gen_pop(480, 920), gain=0.11, pan=-0.12)
    add_mono(L, R, 45.75, gen_pop(560, 1080), gain=0.12, pan=0.12)

    save_stereo_wav(OUT_WAV, L, R)

if __name__ == "__main__":
    main()
