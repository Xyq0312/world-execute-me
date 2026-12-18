"""Audio verification for the v10 complete full film (213.4 s).
Run with work/analysis/.venv-audio/Scripts/python.exe.
"""
import json, subprocess, hashlib, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import correlate

ROOT = Path(__file__).resolve().parents[2]
QA = ROOT / "work" / "qa_v10"
FILES = {
    "full": {
        "video": ROOT / "world.execute(me)_v10_full_213s_1080p30.mp4",
        "master": ROOT / "work" / "render" / "audio" / "master_v10_full.wav",
        "dur": 213.4,
    },
}

def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True, encoding="utf-8", errors="replace").stdout

def md5(p):
    h = hashlib.md5()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()

def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()

def first_above(x, thr_db=-45.0):
    # normalized float; compare sample amplitude to 10^(thr/20)
    thr = 10 ** (thr_db / 20)
    idx = np.where(np.abs(x) > thr)[0]
    return int(idx[0]) if len(idx) else None

def correlate_lag(a, b, sr=48000, max_lag=2400):
    n = min(len(a), len(b), sr * 45)
    a = a[:n].astype(np.float64); b = b[:n].astype(np.float64)
    a -= a.mean(); b -= b.mean()
    den = np.sqrt(np.sum(a * a) * np.sum(b * b)) + 1e-12
    c = correlate(a, b, mode="full", method="fft") / den
    lags = np.arange(-n + 1, n)
    m = np.abs(lags) <= max_lag
    i = int(np.argmax(c[m]))
    return float(c[m][i]), int(lags[m][i])

out = {}
for name, cfg in FILES.items():
    video, master, dur = cfg["video"], cfg["master"], cfg["dur"]
    if not video.exists():
        print("MISSING", video); continue
    info = json.loads(run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(video)]))
    dec = QA / f"decoded_{name}.wav"
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(video), "-vn", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s24le", str(dec)])
    y, sr = sf.read(str(dec), dtype="float32", always_2d=True)
    ym = y.mean(axis=1)
    m, msr = sf.read(str(master), dtype="float32", always_2d=True)
    mm = m.mean(axis=1)
    n = min(len(ym), len(mm))
    # expected sample count for video duration
    expected = int(round(dur * 48000))
    corr, lag = correlate_lag(ym[:n], mm[:n])
    rms_a = float(np.sqrt(np.mean(ym[:n] ** 2))); rms_b = float(np.sqrt(np.mean(mm[:n] ** 2)))
    s_first = first_above(ym[:int(1.0 * sr)], -45.0)
    m_first = first_above(mm[:int(1.0 * sr)], -45.0)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next(s for s in info["streams"] if s["codec_type"] == "audio")
    print("=" * 70)
    print(name, video.name)
    print("format:", info["format"]["format_name"], "dur", info["format"]["duration"], "size", info["format"]["size"], "bitrate", info["format"]["bit_rate"])
    print("video :", v["codec_name"], v["profile"], v["level"], v["width"], "x", v["height"], v["pix_fmt"], v["r_frame_rate"], "frames", v.get("nb_frames"), "color", v.get("color_primaries"), v.get("color_transfer"), v.get("color_space"), v.get("color_range"), "dur", v.get("duration"))
    print("audio :", a["codec_name"], a["profile"], a["sample_rate"], "ch", a["channels"], "bitrate", a.get("bit_rate"), "dur", a.get("duration"), "frames", a.get("nb_frames"))
    print("decoded audio samples:", len(ym), "= %.6f s" % (len(ym) / sr), "expected", expected)
    print("master samples:", len(mm), "= %.6f s" % (len(mm) / msr))
    print("corr vs master: r=%.6f lag=%d samples" % (corr, lag))
    print("RMS video %.4f vs master %.4f (diff %.3f dB)" % (rms_a, rms_b, 20 * np.log10(rms_a / rms_b)))
    print("first >-45 dB: video", (s_first / sr if s_first is not None else None), "master", (m_first / msr if m_first is not None else None))
    # trailing silence check
    tail = ym[-int(0.5 * sr):]
    print("last 0.5s rms dB", round(float(20 * np.log10(np.sqrt(np.mean(tail ** 2)) + 1e-12)), 1))
    out[name] = {
        "file": video.name, "size": int(info["format"]["size"]), "md5": md5(video), "sha256": sha256(video),
        "format_duration": float(info["format"]["duration"]),
        "video": {k: v.get(k) for k in ["codec_name", "profile", "level", "width", "height", "pix_fmt", "r_frame_rate", "avg_frame_rate", "nb_frames", "color_primaries", "color_transfer", "color_space", "color_range", "duration", "bit_rate"]},
        "audio": {k: a.get(k) for k in ["codec_name", "profile", "sample_rate", "channels", "channel_layout", "bit_rate", "duration", "nb_frames"]},
        "decoded_samples": len(ym), "decoded_seconds": len(ym) / sr,
        "master_samples": len(mm), "corr": corr, "lag_samples": lag,
        "rms_video": rms_a, "rms_master": rms_b,
        "first_gt_m45_video_s": (s_first / sr if s_first is not None else None),
        "first_gt_m45_master_s": (m_first / msr if m_first is not None else None),
    }
(QA / "audio_qa.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print("\nwrote", QA / "audio_qa.json")

