"""Full-song faster-whisper large-v3 transcription (text/timing prior only).
Run: python transcribe_full.py [model] [outname]
"""
import json, sys, time
from pathlib import Path
import soundfile as sf
import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent
AUDIO = ROOT / "master16k_mono.wav"

PROMPT = (
    "Switch on the power line. Remember to put on PROTECTION. Lay down your pieces, "
    "and let's begin OBJECT CREATION. Fill in my data parameters. INITIALIZATION. "
    "Set up our new world. And let's begin the SIMULATION. "
    "If I'm a set of points, then I will give you my DIMENSION. If I'm a circle, then I will give you my CIRCUMFERENCE. "
    "If I'm a sine wave, then you can sit on all my TANGENTS. If I approach infinity, then you can be my LIMITATIONS. "
    "Switch my current to AC to DC. And then blind my vision. So dizzy so dizzy. Oh we can travel to A.D to B.C. "
    "And we can unite so deeply so deeply. "
    "If I can, if I can give you all the STIMULATIONS. Then I can, then I can be your only SATISFACTION. "
    "If I can make you happy, I will run the EXECUTION. Though we are trapped in this strange strange SIMULATION. "
    "If I'm an eggplant, then I will give you my NUTRIENTS. If I'm a tomato, then I will give you ANTIOXIDANTS. "
    "If I'm a tabby cat, then I will purr for your ENJOYMENT. If I'm the only god, then you're the proof of my EXISTENCE. "
    "Switch my gender to F to M. And then do whatever from AM to PM. Oh my switch role to S to M. "
    "So we can enter the trance, the trance. "
    "If I can, if I can feel your VIBRATIONS. Then I can, then I can finally be COMPLETION. "
    "Though you have left, you have left, you have left, you have left, you have left, you have left me in ISOLATION. "
    "If I can, if I can erase all the pointless FRAGMENTS. Then maybe, then maybe you won't leave me so DISHEARTENED. "
    "Challenging your God, you have made some ILLEGAL ARGUMENTS. "
    "EXECUTION EXECUTION EXECUTION EXECUTION EXECUTION EXECUTION EXECUTION EXECUTION EXECUTION EXECUTION EXECUTION EXECUTION. "
    "EIN. DOS. TROIS. NE. FEM. LIU. EXECUTION. "
    "If I can, if I can give them all the EXECUTION. Then I can, then I can be your only EXECUTION. "
    "If I can have you back, I will run the EXECUTION. Though we are trapped, we are trapped ah. "
    "I've studied, I've studied how to properly LO-O-OVE. Question me, question me I can answer all LO-O-OVE. "
    "I know the algebraic expression of LO-O-OVE. Though you are free, I am trapped, trapped in LO-O-OVE. EXECUTION."
)

model_name = sys.argv[1] if len(sys.argv) > 1 else "large-v3"
outname = sys.argv[2] if len(sys.argv) > 2 else "whisper_full"
t0 = time.time()
print("loading", model_name, flush=True)
model = WhisperModel(model_name, device="cpu", compute_type="int8",
                     download_root=str(ROOT / "models"), cpu_threads=14)
print("loaded in", round(time.time() - t0, 1), "s", flush=True)
audio, sr = sf.read(str(AUDIO), dtype="float32")
if audio.ndim > 1:
    audio = audio.mean(axis=1)
print("audio", len(audio) / sr, "s", flush=True)
segments, info = model.transcribe(
    audio,
    language="en",
    beam_size=8,
    best_of=8,
    temperature=0.0,
    word_timestamps=True,
    vad_filter=False,
    condition_on_previous_text=True,
    initial_prompt=PROMPT,
    hallucination_silence_threshold=0.8,
)
out = {"model": model_name, "language": info.language, "duration": info.duration,
       "initial_prompt": PROMPT, "segments": []}
for seg in segments:
    words = [{"word": w.word, "start": round(w.start, 3), "end": round(w.end, 3), "prob": round(w.probability, 3)} for w in (seg.words or [])]
    item = {"id": seg.id, "start": round(seg.start, 3), "end": round(seg.end, 3), "text": seg.text,
            "avg_logprob": round(seg.avg_logprob, 4), "no_speech_prob": round(seg.no_speech_prob, 4), "words": words}
    out["segments"].append(item)
    print(f"[{seg.start:7.2f} -> {seg.end:7.2f}] {seg.text}", flush=True)
    print("   " + " ".join(f"{w['word'].strip()}@{w['start']:.2f}-{w['end']:.2f}" for w in words), flush=True)
    (ROOT / (outname + ".json")).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print("saved", outname, "in", round(time.time() - t0, 1), "s", flush=True)
