"""Hypothesis probe: CTC forced alignment of short text spans with base/large to compare wordings/timings."""
import argparse, json, time
from pathlib import Path
import numpy as np
import torch
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
from ctc_blocks import load_audio, align, ROOT

PROBES = [
    ("sat_A", 65.05, 66.42, "SATISFACTION"),
    ("sat_B", 65.05, 66.42, "SOLACE"),
    ("happy_A", 66.12, 68.62, "IF I CAN MAKE YOU HAPPY"),
    ("happy_B", 66.12, 68.62, "IF I CAN I CAN MAKE YOU HAPPY"),
    ("role_A", 95.20, 97.58, "OH MY SWITCH ROLE"),
    ("role_B", 95.20, 97.58, "I WILL SWITCH MY ROLE"),
    ("exe_tail", 69.20, 70.48, "THE EXECUTION"),
    ("exe_div", 69.20, 70.60, "I WILL RUN THE EXECUTION"),
    ("reward_start", 162.30, 166.30, "IF I CAN GIVE THEM ALL THE EXECUTION"),
    ("final", 205.75, 207.35, "EXECUTION"),
    ("god_A", 85.10, 86.80, "IF IM THE ONLY GOD"),
    ("god_B", 85.10, 86.80, "IF IM THE ONLY GODS"),
]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', default=str(ROOT / 'models' / 'wav2vec2-base-960h'))
    ap.add_argument('--audio', default=str(ROOT / 'vocals_full16k.wav'))
    ap.add_argument('--select', default='all')
    ap.add_argument('--threads', type=int, default=2)
    args = ap.parse_args()
    torch.set_num_threads(args.threads)
    try:
        import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    except Exception: pass
    processor = Wav2Vec2Processor.from_pretrained(args.model, local_files_only=True)
    model = Wav2Vec2ForCTC.from_pretrained(args.model, local_files_only=True).eval()
    wav, sr = load_audio(args.audio)
    sel = None if args.select == 'all' else set(args.select.split(','))
    for name, a, b, text in PROBES:
        if sel and name not in sel: continue
        w, meta = align(model, processor, wav, sr, a, b, text)
        conf = float(np.mean([x['conf'] for x in w])) if w else 0.0
        print(f"{name} [{a:.2f}-{b:.2f}] '{text}' c={conf:.3f}: " + ' | '.join(f"{x['text']}@{x['start']:.2f}-{x['end']:.2f}({x['conf']:.2f})" for x in w), flush=True)

if __name__ == '__main__':
    main()
