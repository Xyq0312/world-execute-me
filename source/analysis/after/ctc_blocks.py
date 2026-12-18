"""Block-level Wav2Vec2 CTC forced alignment on the combined vocal stem.
Continuous blocks of several sentences avoid per-line window-boundary contamination.
Reads lines_after_sentences.json; writes forced_align_blocks_<model>.json with word timings
that carry line_id and word index.  Also supports alternative-hypothesis blocks.

Usage: python ctc_blocks.py --model models/wav2vec2-base-960h --audio vocals_full16k.wav --out forced_align_blocks_base.json
"""
import argparse, json, time
from pathlib import Path
import numpy as np
import torch
import torchaudio.functional as F
from scipy.signal import resample_poly
import soundfile as sf
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

ROOT = Path(__file__).resolve().parent

# (block id, first line id, last line id, window start, window end)
BLOCKS = [
    ("B1", "L26", "L32", 60.28, 74.12),
    ("B2", "L33", "L40", 73.95, 88.99),
    ("B3", "L41", "L48", 88.72, 103.55),
    ("B4", "L49", "L58", 103.44, 118.42),
    ("B5", "L59", "L64", 118.34, 133.60),
    ("B6", "L65", "L66", 147.40, 162.25),
    ("B7", "L67", "L72", 162.30, 177.25),
    ("B8", "L73", "L78", 177.02, 192.80),
    ("B9", "L79", "L79", 205.70, 207.70),
]

# optional alternative-text hypotheses (block id -> list of (align_text, label))
ALT = {
    "B1_alt29": {"lines": ["L29"], "ws": 66.10, "we": 68.70,
                 "text": "IF I CAN I CAN MAKE YOU HAPPY", "label": "If I can, I can make you happy"},
    "B1_alt29b": {"lines": ["L29"], "ws": 66.10, "we": 68.70,
                  "text": "IF I CAN MAKE YOU HAPPY", "label": "If I can make you happy"},
    "B3_alt45": {"lines": ["L45"], "ws": 95.30, "we": 97.50,
                 "text": "I WILL SWITCH MY ROLE", "label": "I will switch my role"},
    "B3_alt45b": {"lines": ["L45"], "ws": 95.30, "we": 97.50,
                  "text": "OH MY SWITCH ROLE", "label": "Oh my switch role"},
}


def load_audio(path, sr_target=16000):
    wav, sr = sf.read(str(path), dtype='float32')
    if wav.ndim > 1:
        wav = wav.mean(axis=1)
    if sr != sr_target:
        from math import gcd
        g = gcd(int(sr), int(sr_target))
        wav = resample_poly(wav, sr_target // g, sr // g).astype(np.float32)
    return wav, sr_target


def tokenize_words(processor, align_text):
    """align_text: space-separated words (uppercase).  '-' inside a word = syllable break (space token).
    Returns ids, tok_word (word index or -1), tok_char, words."""
    vocab = processor.tokenizer.get_vocab()
    words = align_text.split()
    ids = []; tok_word = []; tok_char = []
    sp = vocab.get('|')
    unk = vocab.get('<unk>', 3)
    for wi, w in enumerate(words):
        if wi > 0:
            ids.append(sp); tok_word.append(-1); tok_char.append('|')
        for ch in w.upper():
            if ch == '-':
                ids.append(sp); tok_word.append(-1); tok_char.append('|')
            elif ch in vocab:
                ids.append(vocab[ch]); tok_word.append(wi); tok_char.append(ch)
            elif ch.isalpha():
                ids.append(unk); tok_word.append(wi); tok_char.append(ch)
    return ids, tok_word, tok_char, words


def align(model, processor, wav16, sr, ws, we, align_text):
    ids, tok_word, tok_char, words = tokenize_words(processor, align_text)
    a = int(max(0.0, ws) * sr); b = int(min(len(wav16) / sr, we) * sr)
    seg = wav16[a:b]; seg = (seg - seg.mean()) / (seg.std() + 1e-7)
    x = torch.from_numpy(seg).float().unsqueeze(0)
    with torch.inference_mode():
        logits = model(x).logits[0].float()
    T = logits.shape[0]; ratio = (b - a) / sr / T
    logp = torch.log_softmax(logits, dim=-1).cpu()
    target = torch.tensor([ids], dtype=torch.int32)
    blank = processor.tokenizer.pad_token_id
    al, sc = F.forced_align(logp.unsqueeze(0), target, blank=blank)
    al = al[0].numpy(); sc = sc[0].numpy()
    spans = F.merge_tokens(torch.from_numpy(al), torch.from_numpy(sc).exp())
    ws_d = {}; we_d = {}; wc = {}
    for i, sp in enumerate(spans):
        if i >= len(ids): break
        st = ws + sp.start * ratio; en = ws + sp.end * ratio
        w = tok_word[i]
        if w >= 0:
            ws_d.setdefault(w, []).append(float(st)); we_d[w] = max(we_d.get(w, 0.0), float(en)); wc.setdefault(w, []).append(float(sp.score))
    outw = []
    for wi, w in enumerate(words):
        if wi in ws_d:
            outw.append({'text': w, 'start': round(ws_d[wi][0], 3), 'end': round(we_d[wi], 3), 'conf': round(float(np.mean(wc[wi])), 3)})
    return outw, {'frames': int(T), 'frame_sec': round(ratio, 5)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', default=str(ROOT / 'models' / 'wav2vec2-base-960h'))
    ap.add_argument('--audio', default=str(ROOT / 'vocals_full16k.wav'))
    ap.add_argument('--lines', default=str(ROOT / 'lines_after_sentences.json'))
    ap.add_argument('--out', default=str(ROOT / 'forced_align_blocks_base.json'))
    ap.add_argument('--threads', type=int, default=2)
    ap.add_argument('--blocks', default='all')  # comma list of block ids or 'all'
    ap.add_argument('--alt', action='store_true')
    args = ap.parse_args()
    torch.set_num_threads(args.threads)
    try:
        torch.set_num_interop_threads(1)
    except Exception:
        pass
    try:
        import ctypes
        ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    except Exception:
        pass
    t0 = time.time()
    processor = Wav2Vec2Processor.from_pretrained(args.model, local_files_only=True)
    model = Wav2Vec2ForCTC.from_pretrained(args.model, local_files_only=True).eval()
    print('model loaded', round(time.time() - t0, 1), flush=True)
    wav16, sr = load_audio(args.audio)
    lines = {l['id']: l for l in json.loads(Path(args.lines).read_text(encoding='utf-8'))}
    order = [l['id'] for l in json.loads(Path(args.lines).read_text(encoding='utf-8'))]
    blocks = []
    if args.alt:
        for bid, spec in ALT.items():
            blocks.append({'id': bid, 'text': spec['text'], 'ws': spec['ws'], 'we': spec['we'], 'label': spec['label'], 'line_ids': spec['lines']})
    else:
        sel = None if args.blocks == 'all' else set(args.blocks.split(','))
        for bid, first, last, ws, we in BLOCKS:
            if sel and bid not in sel:
                continue
            ids = order[order.index(first):order.index(last) + 1]
            blocks.append({'id': bid, 'ws': ws, 'we': we, 'line_ids': ids,
                           'text': ' '.join(lines[i]['align'] for i in ids)})
    out = {'model': args.model, 'audio': args.audio, 'blocks': []}
    for blk in blocks:
        t1 = time.time()
        words, meta = align(model, processor, wav16, sr, blk['ws'], blk['we'], blk['text'])
        # assign line ids sequentially by align-token counts
        line_ids = blk.get('line_ids', [])
        res = {'id': blk['id'], 'window': [blk['ws'], blk['we']], 'text': blk['text'], 'label': blk.get('label'), 'meta': meta, 'words': []}
        # map words to lines using token counts of align texts (words can merge/split 1:1 with align tokens)
        tok_counts = []
        for lid in line_ids:
            tok_counts.append(len(lines[lid]['align'].split()))
        wi = 0
        per_line = []
        for lid, n in zip(line_ids, tok_counts):
            wl = words[wi:wi + n]; wi += n
            for w in wl:
                w['line_id'] = lid
            per_line.append({'line_id': lid, 'words': wl})
        res['lines'] = per_line
        res['mean_conf'] = round(float(np.mean([w['conf'] for w in words])), 3) if words else 0.0
        out['blocks'].append(res)
        print(f"== {blk['id']} [{blk['ws']:.2f}-{blk['we']:.2f}] c={res['mean_conf']:.2f} ({time.time()-t1:.1f}s)")
        for pl in per_line:
            print(f"  {pl['line_id']}: " + ' | '.join(f"{w['text']}@{w['start']:.2f}-{w['end']:.2f}" for w in pl['words']))
        Path(args.out).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    print('saved', args.out, 'elapsed', round(time.time() - t0, 1), flush=True)


if __name__ == '__main__':
    main()
