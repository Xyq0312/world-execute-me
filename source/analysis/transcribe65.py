import json, sys, time
from pathlib import Path
import soundfile as sf
import numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent
AUDIO = ROOT / "first65.wav"

model_name = sys.argv[1] if len(sys.argv) > 1 else "large-v3"
outname = sys.argv[2] if len(sys.argv) > 2 else "whisper_large_v3"
print("loading", model_name, flush=True)
t0 = time.time()
device = sys.argv[3] if len(sys.argv) > 3 else "cpu"
ctype = "int8" if device == "cpu" else "float16"
model = WhisperModel(model_name, device=device, compute_type=ctype, download_root=str(ROOT / "models"), cpu_threads=14)
print("loaded in", round(time.time() - t0, 1), "s", flush=True)
audio_raw, sr = sf.read(str(AUDIO), dtype="float32")
if audio_raw.ndim > 1:
    audio_raw = audio_raw.mean(axis=1)
audio16 = resample_poly(audio_raw, 16000, sr).astype(np.float32)
print("audio", len(audio16) / 16000.0, "s", flush=True)
segments, info = model.transcribe(
    audio16,
    language="en",
    beam_size=8,
    best_of=8,
    temperature=0.0,
    word_timestamps=True,
    vad_filter=False,
    condition_on_previous_text=True,
    initial_prompt="Switch on the power line. Remember to put on protection. Lay down your pieces, and let's begin object creation. Fill in my data parameters. Initialization. Set up our new world. And let's begin the simulation. If I'm a set of points, then I will give you my dimension.",
    hallucination_silence_threshold=0.5,
)
out = {"model": model_name, "language": info.language, "duration": info.duration, "segments": []}
for seg in segments:
    words = [{"word": w.word, "start": round(w.start, 3), "end": round(w.end, 3), "prob": round(w.probability, 3)} for w in (seg.words or [])]
    item = {"id": seg.id, "start": round(seg.start, 3), "end": round(seg.end, 3), "text": seg.text, "avg_logprob": round(seg.avg_logprob, 4), "no_speech_prob": round(seg.no_speech_prob, 4), "words": words}
    out["segments"].append(item)
    print(f"[{seg.start:6.2f} -> {seg.end:6.2f}] {seg.text}", flush=True)
    print("   " + " ".join(f"{w['word'].strip()}@{w['start']:.2f}-{w['end']:.2f}" for w in words), flush=True)
(ROOT / (outname + ".json")).write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
print("saved", outname, "in", round(time.time() - t0, 1), "s")

