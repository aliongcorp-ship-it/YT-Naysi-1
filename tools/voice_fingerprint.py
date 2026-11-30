#!/usr/bin/env python3
"""voice_fingerprint — ukur ciri akustik sebuah rekaman suara.

Dipakai untuk mencocokkan suara referensi dengan kandidat TTS tanpa harus
mendengarkannya: pitch (F0), rentang nada, kerapatan suku kata, dan panjang
jeda. Semua angka dihitung dari sinyal, bukan dari kesan.

    python3 tools/voice_fingerprint.py ref.mp3 kandidat.mp3

Butuh numpy + imageio-ffmpeg (ffmpeg untuk decode).
"""
import json
import subprocess
import sys

import numpy as np


def decode(path: str, sr: int = 16000) -> np.ndarray:
    try:
        import imageio_ffmpeg
    except ImportError as err:  # pragma: no cover
        raise SystemExit("butuh imageio-ffmpeg: pip install imageio-ffmpeg") from err
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    raw = subprocess.run(
        [ff, "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", str(sr), "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0, sr


def frame_signal(x: np.ndarray, sr: int, win: float = 0.04, hop: float = 0.01):
    n = int(win * sr)
    h = int(hop * sr)
    if len(x) < n:
        return np.zeros((0, n), dtype=np.float32)
    count = 1 + (len(x) - n) // h
    idx = np.arange(n)[None, :] + h * np.arange(count)[:, None]
    return x[idx]


def f0_track(frames: np.ndarray, sr: int, fmin: float = 60.0, fmax: float = 400.0):
    """autokorelasi ternormalisasi per frame; 0 berarti tak bersuara"""
    win = frames.shape[1]
    lag_min = int(sr / fmax)
    lag_max = int(sr / fmin)
    out = np.zeros(len(frames), dtype=np.float32)
    energy = np.sqrt((frames ** 2).mean(axis=1))
    thresh = max(0.012, float(np.percentile(energy, 60)) * 0.45)
    for i, fr in enumerate(frames):
        if energy[i] < thresh:
            continue
        fr = fr - fr.mean()
        ac = np.correlate(fr, fr, mode="full")[win - 1:]
        if ac[0] <= 0:
            continue
        ac = ac / ac[0]
        seg = ac[lag_min:lag_max]
        if len(seg) == 0:
            continue
        k = int(np.argmax(seg))
        if seg[k] < 0.28:
            continue
        lag = lag_min + k
        # interpolasi parabola untuk presisi sub-lag
        if 0 < k < len(seg) - 1:
            a, b, c = seg[k - 1], seg[k], seg[k + 1]
            denom = a - 2 * b + c
            shift = 0.5 * (a - c) / denom if denom != 0 else 0.0
        else:
            shift = 0.0
        f0 = sr / (lag + shift)
        if fmin <= f0 <= fmax:
            out[i] = f0
    return out, energy, thresh


def syllables(energy: np.ndarray, hop_s: float, thresh: float) -> tuple[int, float]:
    """puncak energi sebagai pendekatan jumlah suku kata + lama bicara"""
    voiced = energy > thresh * 1.15
    if not voiced.any():
        return 0, 0.0
    speech_s = float(voiced.sum()) * hop_s
    peaks = 0
    armed = True
    for i in range(1, len(energy) - 1):
        if not voiced[i]:
            armed = True
            continue
        if armed and energy[i] >= energy[i - 1] and energy[i] > energy[i + 1]:
            peaks += 1
            armed = False
    return peaks, speech_s


def pauses(energy: np.ndarray, hop_s: float, thresh: float) -> tuple[float, int]:
    silent = energy <= thresh
    runs, run = [], 0
    for s in silent:
        if s:
            run += 1
        elif run:
            runs.append(run * hop_s)
            run = 0
    if run:
        runs.append(run * hop_s)
    real = [r for r in runs if r >= 0.25]
    return (float(np.mean(real)) if real else 0.0), len(real)


def centroid(frames: np.ndarray, sr: int) -> float:
    spec = np.abs(np.fft.rfft(frames * np.hanning(frames.shape[1]), axis=1))
    freqs = np.fft.rfftfreq(frames.shape[1], 1 / sr)
    mag = spec.sum(axis=0) + 1e-9
    return float((mag * freqs).sum() / mag.sum())


def analyze(path: str) -> dict:
    x, sr = decode(path)
    frames = frame_signal(x, sr)
    f0, energy, thresh = f0_track(frames, sr)
    voiced = f0[f0 > 0]
    syl, speech_s = syllables(energy, 0.01, thresh)
    pause_mean, pause_n = pauses(energy, 0.01, thresh)
    return {
        "file": path.split("/")[-1],
        "duration_s": round(len(x) / sr, 2),
        "speech_s": round(speech_s, 2),
        "speech_ratio": round(speech_s / (len(x) / sr), 2),
        "f0_median_hz": round(float(np.median(voiced)), 1) if len(voiced) else 0.0,
        "f0_p10_hz": round(float(np.percentile(voiced, 10)), 1) if len(voiced) else 0.0,
        "f0_p90_hz": round(float(np.percentile(voiced, 90)), 1) if len(voiced) else 0.0,
        "f0_std_hz": round(float(np.std(voiced)), 1) if len(voiced) else 0.0,
        "syllables": syl,
        "syll_per_speech_s": round(syl / speech_s, 2) if speech_s else 0.0,
        "pause_mean_s": round(pause_mean, 2),
        "pauses": pause_n,
        "spectral_centroid_hz": round(centroid(frames, sr), 0),
    }


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit("pakai: voice_fingerprint.py <berkas> [berkas...]")
    rows = [analyze(p) for p in sys.argv[1:]]
    print(json.dumps(rows, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
