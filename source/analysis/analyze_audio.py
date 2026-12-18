import json
from pathlib import Path
import numpy as np
import soundfile as sf
import librosa
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
AUDIO = ROOT / "first65.wav"
y, sr = sf.read(str(AUDIO), dtype="float32")
y_mono = y.mean(axis=1) if y.ndim > 1 else y
hop = 256
S = np.abs(librosa.stft(y_mono, n_fft=2048, hop_length=hop))
freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
times = librosa.frames_to_time(np.arange(S.shape[1]), sr=sr, hop_length=hop)

def band_energy(lo, hi):
    m = (freqs >= lo) & (freqs < hi)
    return np.sqrt(np.mean(S[m] ** 2, axis=0))

def norm_db(x):
    d = 20 * np.log10(np.maximum(x, 1e-8))
    return d - d.max()

rms = librosa.feature.rms(y=y_mono, frame_length=2048, hop_length=hop)[0]
rms_db = norm_db(rms)
vocal_band = band_energy(300, 3500)
vocal_db = norm_db(vocal_band)
low_band = band_energy(40, 160)
low_db = norm_db(low_band)
high_band = band_energy(4000, 12000)
high_db = norm_db(high_band)
onset_env = librosa.onset.onset_strength(y=y_mono, sr=sr, hop_length=hop, aggregate=np.median)
onsets = librosa.onset.onset_detect(y=y_mono, sr=sr, hop_length=hop, backtrack=True, units="time", onset_envelope=onset_env)

# only first 60s for beat tracking
env60 = onset_env[:int(60*sr/hop)]
tempo, beats = librosa.beat.beat_track(onset_envelope=env60, sr=sr, hop_length=hop, units="time", trim=False)
# tempogram candidates
ac = librosa.autocorrelate(env60, max_size=len(env60)//2)
lags = np.arange(len(ac)) * hop / sr
bpms = 60.0 / np.maximum(lags, 1e-6)
mask = (bpms >= 50) & (bpms <= 220)
# local maxima only
cand = []
for i in np.where(mask)[0]:
    if i > 0 and i < len(ac)-1 and ac[i] >= ac[i-1] and ac[i] >= ac[i+1]:
        cand.append((float(ac[i]), float(bpms[i])))
bpm_scores = sorted(cand, reverse=True)[:20]

out = {
    "sr": sr, "duration": float(len(y_mono)/sr), "hop": hop,
    "tempo": float(np.asarray(tempo).ravel()[0]), "beats": [round(float(b), 4) for b in beats],
    "top_autocorr_bpms": [(round(s, 2), round(b, 2)) for s, b in bpm_scores[:15]],
    "onsets": [round(float(t), 4) for t in onsets],
    "rms_db": [round(float(v), 2) for v in rms_db],
    "vocal_db": [round(float(v), 2) for v in vocal_db],
    "low_db": [round(float(v), 2) for v in low_db],
    "high_db": [round(float(v), 2) for v in high_db],
    "times": [round(float(t), 4) for t in times],
}
(ROOT / "audio_features.json").write_text(json.dumps(out), encoding="utf-8")
print("tempo:", out["tempo"])
print("top bpm:", [(round(s,1), round(b,2)) for s,b in bpm_scores[:12]])
print("beats:", [round(float(b),2) for b in beats])
print("num onsets:", len(onsets))
print("duration:", out["duration"])

# overview chart with PIL
W, H = 2400, 1100
img = Image.new("RGB", (W, H), (8, 10, 12))
d = ImageDraw.Draw(img)
def X(t): return int(60 + (t / 60.0) * (W - 120))
def Y(v, top, height): return int(top + (1 - max(0, min(1, (v + 45) / 45.0))) * height)
# 1 waveform envelope
win = int(0.015 * sr)
env = np.sqrt(np.convolve(y_mono[:60*sr] ** 2, np.ones(win)/win, mode="same"))
for i in range(120, W-60, 2):
    t = (i - 60) / (W - 120) * 60.0
    v = env[min(len(env)-1, int(t * sr))]
    hh = int(v * 175)
    d.line([(i, 60 + 180 - hh), (i, 60 + 180 + hh)], fill=(45, 190, 120))
# 2 curves
colors = [(245,245,240),(90,170,255),(255,170,60),(200,90,255)]
for j, arr in enumerate([rms_db, vocal_db, low_db, high_db]):
    top = 440 + j * 150
    pts = []
    for i in range(0, len(times), 3):
        if times[i] > 60: break
        pts.append((X(times[i]), top + int((1 - max(0, min(1, (arr[i] + 45) / 45.0))) * 110)))
    d.line(pts, fill=colors[j], width=2)
    d.text((15, top - 12), ["RMS", "VOCAL 300-3500", "LOW 40-160", "HIGH 4k-12k"][j], fill=colors[j])
# 3 onset env
for i in range(0, len(times), 2):
    if times[i] > 60: break
    v = max(0, min(1, onset_env[i] / (np.percentile(onset_env[:int(60*sr/hop)], 99) + 1e-6)))
    d.line([(X(times[i]), 1040), (X(times[i]), 1040 - int(v * 80))], fill=(255, 90, 120))
# grid
for s in range(0, 61, 2):
    x = X(s)
    d.line([(x, 30), (x, 1060)], fill=(35, 40, 44) if s % 10 else (65, 72, 76))
    d.text((x + 3, 14), str(s), fill=(170, 180, 184))
for b in beats:
    if b <= 60:
        d.line([(X(b), 1040), (X(b), 940)], fill=(230, 230, 230), width=2)
img.save(ROOT / "audio_overview.png")
print("chart saved")
