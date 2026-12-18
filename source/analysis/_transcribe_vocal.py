import json, time
from pathlib import Path
import soundfile as sf
import numpy as np
from faster_whisper import WhisperModel
ROOT=Path(__file__).resolve().parent
model=WhisperModel('large-v3',device='cpu',compute_type='int8',download_root=str(ROOT/'models'),cpu_threads=14)
audio,sr=sf.read(str(ROOT/'vocals16k.wav'),dtype='float32')
if audio.ndim>1: audio=audio.mean(axis=1)
audio=audio[:60*16000]
prompt=("Switch on the power line. Remember to put on protection. Lay down your pieces, and let's begin object creation. "
        "Fill in my data parameters. Initialization. Set up our new world. And let's begin the simulation. "
        "If I'm a set of points, then I will give you my dimension. If I'm a circle, then I will give you my circumference. "
        "If I'm a sine wave, then you can sit on all my tangents. If I approach infinity, then you can be my limitations. "
        "Switch my current to AC to DC. And then blind my vision. So dizzy so dizzy. Oh we can travel to A.D. to B.C. "
        "And we can unite so deeply so deeply. If I can live, I can give you all the stimulations.")
segments,info=model.transcribe(audio,language='en',beam_size=8,best_of=8,temperature=0.0,word_timestamps=True,vad_filter=False,
    condition_on_previous_text=False,initial_prompt=prompt,hallucination_silence_threshold=0.5)
out={'segments':[]}
for seg in segments:
    words=[{'word':w.word,'start':round(w.start,3),'end':round(w.end,3),'prob':round(w.probability,3)} for w in (seg.words or [])]
    out['segments'].append({'start':round(seg.start,3),'end':round(seg.end,3),'text':seg.text,'words':words})
    print(f'[{seg.start:.2f}-{seg.end:.2f}] {seg.text}',flush=True)
    print('  '+' '.join(f"{w['word'].strip()}@{w['start']:.2f}-{w['end']:.2f}({w['prob']:.2f})" for w in words),flush=True)
(ROOT/'whisper_vocals60.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf8')
