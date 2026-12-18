"""Chunked small.en pass over 102-212s (no prompt, no speech-skip, per-chunk condition off).
Gives reliable *coverage* and coarse word timings for the tail; final times come from CTC+onsets.
"""
import ctypes, json, time
from pathlib import Path
import soundfile as sf
import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent
AUDIO = ROOT / 'master16k_mono.wav'
MODEL = str(ROOT / 'models' / 'small-en-local')
OUT = ROOT / 'whisper_tail_chunks.json'
try:
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
except Exception:
    pass

audio, sr = sf.read(str(AUDIO), dtype='float32')
if audio.ndim > 1:
    audio = audio.mean(axis=1)
t0 = time.time()
model = WhisperModel(MODEL, device='cpu', compute_type='int8', cpu_threads=4)
print('loaded', round(time.time() - t0, 2), flush=True)
bounds = [102.0, 112.0, 122.0, 132.0, 142.0, 152.0, 162.0, 172.0, 182.0, 192.0, 202.0, 211.9067]
out = {'model': 'small.en', 'mode': 'chunked, no prompt, no_speech_threshold=None, condition_on_previous_text=False', 'segments': []}
for i in range(len(bounds) - 1):
    a, b = bounds[i], bounds[i + 1]
    seg = audio[int(a * sr):int(b * sr)]
    segments, info = model.transcribe(seg, language='en', beam_size=5, best_of=5, temperature=0.0,
                                      word_timestamps=True, vad_filter=False, condition_on_previous_text=False,
                                      no_speech_threshold=None, log_prob_threshold=None,
                                      compression_ratio_threshold=None, hallucination_silence_threshold=None)
    print(f'--- chunk {a:.1f}-{b:.1f} ---', flush=True)
    for s in segments:
        words = [{'word': w.word, 'start': round(w.start + a, 3), 'end': round(w.end + a, 3), 'prob': round(w.probability, 3)} for w in (s.words or [])]
        item = {'chunk': [a, b], 'start': round(s.start + a, 3), 'end': round(s.end + a, 3), 'text': s.text,
                'avg_logprob': round(s.avg_logprob, 4), 'no_speech_prob': round(s.no_speech_prob, 4), 'words': words}
        out['segments'].append(item)
        print(f'[{item["start"]:7.2f}->{item["end"]:7.2f}] {s.text}', flush=True)
        print('   ' + ' '.join(f"{w['word'].strip()}@{w['start']:.2f}-{w['end']:.2f}" for w in words), flush=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print('saved', OUT, 'in', round(time.time() - t0, 1), 's', flush=True)
