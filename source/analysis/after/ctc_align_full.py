"""Wav2Vec2 CTC forced alignment over the full song (per-line windows), on vocal stem
(or mix if no stem).  Base + large cross-check.  Low-thread/low-CPU friendly.

Usage:
  python ctc_align_full.py --model models/wav2vec2-base-960h --audio vocals48k.wav \
      --lines lines_full.json --out forced_align_w2v_base.json [--threads 2]

lines_full.json: [{id, text, align, ws, we}] in chronological order.
"""
import argparse, json, re, time, os
from pathlib import Path
import numpy as np
import soundfile as sf
import torch
import torchaudio.functional as F
from scipy.signal import resample_poly
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

ROOT = Path(__file__).resolve().parent


def load_audio(path, sr_target=16000):
    wav, sr = sf.read(str(path), dtype='float32')
    if wav.ndim > 1:
        wav = wav.mean(axis=1)
    if sr != sr_target:
        from math import gcd
        g = gcd(int(sr), int(sr_target))
        wav = resample_poly(wav, sr_target // g, sr // g).astype(np.float32)
    return wav, sr_target


def align_line(model, processor, wav16, sr, ws, we, align_text, debug=False):
    """Return word spans, char spans for a line.  align_text uses SPACES between words;
    '-' joins syllabic parts within one word (e.g. LO-O-OVE); punctuation ignored."""
    vocab = processor.tokenizer.get_vocab()
    # Build word list exactly as displayed (hyphen kept inside a word)
    words = align_text.split()
    ids = []
    tok_word = []
    tok_char = []
    space_id = vocab.get('|', vocab.get(' '))
    unk_id = vocab.get('<unk>', 3)
    for wi, w in enumerate(words):
        if wi > 0 and space_id is not None:
            ids.append(space_id); tok_word.append(-1); tok_char.append('|')
        for ch in w.upper():
            if ch == '-':
                # syllable separator: allow a short optional boundary, no acoustic unit
                if space_id is not None:
                    ids.append(space_id); tok_word.append(-1); tok_char.append('|')
                continue
            if ch in vocab:
                ids.append(vocab[ch]); tok_word.append(wi); tok_char.append(ch)
            elif ch == "'" and "'" in vocab:
                ids.append(vocab["'"]); tok_word.append(wi); tok_char.append("'")
            elif ch.isalpha():
                ids.append(unk_id); tok_word.append(wi); tok_char.append(ch)
            # skip other punctuation (e.g. '.')
    a = int(max(0.0, ws) * sr); b = int(min(len(wav16) / sr, we) * sr)
    seg = wav16[a:b]
    seg = seg - seg.mean()
    seg = seg / (seg.std() + 1e-7)
    x = torch.from_numpy(seg).float().unsqueeze(0)
    with torch.inference_mode():
        logits = model(x).logits[0].float()
    logp = torch.log_softmax(logits, dim=-1).cpu()
    T = logp.shape[0]
    ratio = (b - a) / sr / T
    target = torch.tensor([ids], dtype=torch.int32)
    # torchaudio.functional.forced_align expects blank index
    blank = processor.tokenizer.pad_token_id if processor.tokenizer.pad_token_id is not None else 0
    al, sc = F.forced_align(logp.unsqueeze(0), target, blank=blank)
    al = al[0].cpu().numpy(); sc = sc[0].cpu().numpy()
    spans = F.merge_tokens(torch.from_numpy(al), torch.from_numpy(sc).exp())
    chars = []
    wstart = {}; wend = {}; wconf = {}
    for i, sp in enumerate(spans):
        if i >= len(ids):
            break
        st = ws + sp.start * ratio
        en = ws + sp.end * ratio
        w = tok_word[i]
        chars.append({'ch': tok_char[i], 'start': round(float(st), 3), 'end': round(float(en), 3),
                      'score': round(float(sp.score), 3), 'word': w})
        if w >= 0:
            wstart[w] = min(wstart.get(w, 1e9), float(st))
            wend[w] = max(wend.get(w, 0.0), float(en))
            wconf.setdefault(w, []).append(float(sp.score))
    out = []
    for wi, w in enumerate(words):
        if wi in wstart:
            out.append({'text': w, 'start': round(wstart[wi], 3), 'end': round(wend[wi], 3),
                        'conf': round(float(np.mean(wconf[wi])), 3)})
    return out, chars, {'frames': int(T), 'frame_sec': round(ratio, 5)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', default=str(ROOT / 'models' / 'wav2vec2-base-960h'))
    ap.add_argument('--audio', default=str(ROOT / 'vocals48k.wav'))
    ap.add_argument('--lines', default=str(ROOT / 'lines_full.json'))
    ap.add_argument('--out', default=str(ROOT / 'forced_align_w2v_base.json'))
    ap.add_argument('--threads', type=int, default=2)
    ap.add_argument('--limit-start', type=float, default=-1)
    args = ap.parse_args()
    torch.set_num_threads(args.threads)
    try:
        torch.set_num_interop_threads(1)
    except Exception:
        pass
    try:
        import ctypes
        ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)  # BELOW_NORMAL
    except Exception as e:
        print('priority set failed', e)
    t0 = time.time()
    processor = Wav2Vec2Processor.from_pretrained(args.model, local_files_only=True)
    model = Wav2Vec2ForCTC.from_pretrained(args.model, local_files_only=True).eval()
    print('model loaded', round(time.time() - t0, 1), flush=True)
    wav16, sr = load_audio(args.audio)
    print('audio', round(len(wav16) / sr, 3), 's', flush=True)
    lines = json.loads(Path(args.lines).read_text(encoding='utf-8'))
    results = []
    for ln in lines:
        if ln['we'] <= args.limit_start:
            continue
        t1 = time.time()
        words, chars, meta = align_line(model, processor, wav16, sr, ln['ws'], ln['we'], ln['align'])
        mean_conf = float(np.mean([w['conf'] for w in words])) if words else 0.0
        results.append({'id': ln['id'], 'text': ln['text'], 'align': ln['align'], 'window': [ln['ws'], ln['we']],
                        'words': words, 'chars': chars, 'mean_conf': round(mean_conf, 3), **meta})
        print(f"{ln['id']} c={mean_conf:.2f} ({time.time()-t1:.1f}s): " + ' | '.join(f"{w['text']}@{w['start']:.2f}-{w['end']:.2f}" for w in words), flush=True)
        Path(args.out).write_text(json.dumps({'method': 'transformers Wav2Vec2ForCTC + torchaudio forced_align', 'model': args.model,
                                              'audio': args.audio, 'lines': results}, ensure_ascii=False, indent=1), encoding='utf-8')
    print('saved', args.out, 'elapsed', round(time.time() - t0, 1), flush=True)


if __name__ == '__main__':
    main()
