#!/usr/bin/env python3
"""Gera os sons do elevador (mono, 44100 Hz) e converte para .ogg com oggenc -q 4.
Somente stdlib. Uso: python3 tools/make_sounds.py"""
import math
import os
import random
import struct
import subprocess
import sys
import tempfile
import wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "packs", "elevador_rp", "sounds", "elev")
PEAK = 10 ** (-3 / 20)  # -3 dBFS


def normalize(x):
    m = max(abs(v) for v in x)
    return [v * PEAK / m for v in x]


def motor():
    rnd = random.Random(1234)
    dur, att, rel = 1.2, 0.15, 0.35
    n = int(SR * dur)
    out = []
    phase = 0.0
    lp = 0.0
    for i in range(n):
        t = i / SR
        f = 110 + 3 * math.sin(2 * math.pi * 1.7 * t)  # oscilação lenta de +-3 Hz
        phase += 2 * math.pi * f / SR
        s = math.sin(phase) + 0.5 * math.sin(2 * phase) + 0.3 * math.sin(3 * phase)
        lp += 0.05 * (rnd.uniform(-1, 1) - lp)  # ruído filtrado (passa-baixa)
        s += 0.6 * lp * 3
        env = min(1.0, t / att, (dur - t) / rel)
        out.append(s * env)
    return normalize(out)


def ding():
    note = 0.5
    n1 = int(SR * note)
    out = [0.0] * (n1 * 2)
    for k, f0 in enumerate((659.25, 523.25)):  # Mi5, Do5
        for i in range(n1):
            t = i / SR
            s = math.sin(2 * math.pi * f0 * t) + 0.4 * math.sin(2 * math.pi * 2 * f0 * t) + 0.15 * math.sin(2 * math.pi * 3 * f0 * t)
            env = math.exp(-t / 0.35) * min(1.0, t / 0.003) * min(1.0, (note - t) / 0.02)
            out[k * n1 + i] += s * env
    return normalize(out)


def write_wav(path, x):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", max(-32767, min(32767, round(v * 32767)))) for v in x))


def main():
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, fn in (("motor", motor), ("ding", ding)):
            wav = os.path.join(tmp, name + ".wav")
            write_wav(wav, fn())
            ogg = os.path.join(OUT, name + ".ogg")
            subprocess.run(["oggenc", "-q", "4", "-Q", "-o", ogg, wav], check=True)
            print("ok", os.path.relpath(ogg))


if __name__ == "__main__":
    sys.exit(main())
