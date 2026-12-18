"""Lightweight faster-whisper small.en for the tail (103 s -> end); BelowNormal priority, 4 threads.
Writes whisper_tail.json with absolute times (offset added).  Mix 16k mono.
"""
import ctypes, json, sys, time
from pathlib import Path
import soundfile as sf
import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent
AUDIO = ROOT / 'master16k_mono.wav'
OFFSET = 102.0
MODEL = str(ROOT / 'models' / 'small-en-local')
OUT = ROOT / 'whisper_tail.json'

try:
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)  # BELOW_NORMAL
except Exception as e:
    print('priority set failed', e)

PROMPT = (
    "So we can enter the trance, the trance. "
    "If I can, if I can feel your VIBRATIONS. Then I can, then I can finally be COMPLETION. "
    "Though you have left, you have left, you have left, you have left, you have left, you have left me in ISOLATION. "
    "If I can, if I can erase all the pointless FRAGMENTS. Then maybe, then maybe you won't leave me so DISHEARTENED. "
    "Challenging your God, you have made some ILLEGAL ARGUMENTS. "
    "EXECUTION. EXECUTION. EXECUTION. EXECUTION. EXECUTION. EXECUTION. EXECUTION. EXECUTION. EXECUTION. EXECUTION. EXECUTION. EXECUTION. "
    "EIN. DOS. TROIS. NE. FEM. LIU. EXECUTION. "
    "If I can, if I can give them all the EXECUTION. Then I can, then I can be your only EXECUTION. "
    "If I can have you back, I will run the EXECUTION. Though we are trapped, we are trapped ah. "
    "I've studied, I've studied how to properly LOVE. Question me, question me I can answer all LOVE. "
    "I know the algebraic expression of LOVE. Though you are free, I am trapped, trapped in LOVE. EXECUTION."
)

t0 = time.time()
print('loading small.en', flush=True)
model = WhisperModel(MODEL, device='cpu', compute_type='int8', cpu_threads=4)
print('loaded', round(time.time() - t0, 1), flush=True)
audio, sr = sf.read(str(AUDIO), dtype='float32')
if audio.ndim > 1:
    audio = audio.mean(axis=1)
a = int(OFFSET * sr)
seg_audio = audio[a:]
segments, info = model.transcribe(seg_audio, language='en', beam_size=8, best_of=8, temperature=0.0,
                                  word_timestamps=True, vad_filter=False, condition_on_previous_text=True,
                                  initial_prompt=PROMPT, hallucination_silence_threshold=0.8)
out = {'model': 'small.en', 'audio': 'master16k_mono.wav', 'offset': OFFSET, 'duration': len(audio) / sr, 'segments': []}
for seg in segments:
    words = [{'word': w.word, 'start': round(w.start + OFFSET, 3), 'end': round(w.end + OFFSET, 3), 'prob': round(w.probability, 3)} for w in (seg.words or [])]
    item = {'id': seg.id, 'start': round(seg.start + OFFSET, 3), 'end': round(seg.end + OFFSET, 3), 'text': seg.text,
            'avg_logprob': round(seg.avg_logprob, 4), 'no_speech_prob': round(seg.no_speech_prob, 4), 'words': words}
    out['segments'].append(item)
    print(f"[{item['start']:7.2f} -> {item['end']:7.2f}] {seg.text}", flush=True)
    print('   ' + ' '.join(f"{w['word'].strip()}@{w['start']:.2f}-{w['end']:.2f}" for w in words), flush=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print('saved', OUT, 'in', round(time.time() - t0, 1), 's', flush=True)
