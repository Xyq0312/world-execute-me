"""Character-level CTC forced alignment with torchaudio Wav2Vec2 (independent cross-check)."""
import argparse, json, re, time
from pathlib import Path
import numpy as np
import soundfile as sf
import torch
import torchaudio
import torchaudio.functional as F

ROOT = Path(__file__).resolve().parent

# (id, display text, alignment text, window start, window end)
LINES = [
    ("L01", "Switch on the power line", "SWITCH ON THE POWER LINE", 0.00, 1.82),
    ("L02", "Remember to put on PROTECTION", "REMEMBER TO PUT ON PROTECTION", 1.70, 3.75),
    ("L03", "Lay down your pieces", "LAY DOWN YOUR PIECES", 3.72, 5.30),
    ("L04", "And let's begin OBJECT CREATION", "AND LETS BEGIN OBJECT CREATION", 5.20, 7.42),
    ("L05", "Fill in my data parameters", "FILL IN MY DATA PARAMETERS", 7.40, 9.98),
    ("L06", "INITIALIZATION", "INITIALIZATION", 9.80, 11.10),
    ("L07", "Set up our new world", "SET UP OUR NEW WORLD", 11.02, 12.84),
    ("L08", "And let's begin the SIMULATION", "AND LETS BEGIN THE SIMULATION", 12.74, 14.62),
    ("L09", "If I'm a set of points", "IF IM A SET OF POINTS", 29.35, 31.38),
    ("L10", "Then I will give you my DIMENSION", "THEN I WILL GIVE YOU MY DIMENSION", 31.25, 33.28),
    ("L11", "If I'm a circle", "IF IM A CIRCLE", 33.20, 34.90),
    ("L12", "Then I will give you my CIRCUMFERENCE", "THEN I WILL GIVE YOU MY CIRCUMFERENCE", 34.75, 37.25),
    ("L13", "If I'm a sine wave", "IF IM A SINE WAVE", 37.10, 38.72),
    ("L14", "Then you can sit on all my TANGENTS", "THEN YOU CAN SIT ON ALL MY TANGENTS", 38.58, 40.86),
    ("L15", "If I approach infinity", "IF I APPROACH INFINITY", 40.70, 42.34),
    ("L16", "Then you can be my LIMITATIONS", "THEN YOU CAN BE MY LIMITATIONS", 42.12, 44.25),
    ("L17", "Switch my current", "SWITCH MY CURRENT", 43.82, 45.88),
    ("L18", "To AC to DC", "TO A C TO D C", 45.72, 47.72),
    ("L19", "And then blind my vision", "AND THEN BLIND MY VISION", 47.58, 49.58),
    ("L20", "So dizzy so dizzy", "SO DIZZY SO DIZZY", 49.42, 51.42),
    ("L21", "Oh we can travel", "OH WE CAN TRAVEL", 51.28, 53.20),
    ("L22", "To A.D. to B.C.", "TO A D TO B C", 53.04, 55.05),
    ("L23", "And we can unite", "AND WE CAN UNITE", 54.88, 57.02),
    ("L24", "So deeply so deeply", "SO DEEPLY SO DEEPLY", 56.86, 58.82),
    ("L25", "If I can live", "IF I CAN LIVE", 58.72, 60.75),
    ("L26", "I can give you all the stimulations", "I CAN GIVE YOU ALL THE STIMULATIONS", 60.30, 62.95),
    ("L27", "Then we can end it all", "THEN WE CAN END IT ALL", 62.82, 64.80),
]


def normalize_text(s):
    s = s.upper().replace("'", "'")
    out = []
    for ch in s:
        if ch == ' ':
            out.append('|')
        elif 'A' <= ch <= 'Z' or ch == "'":
            out.append(ch)
    # collapse multiple |
    txt = ''.join(out)
    txt = re.sub(r'\|+', '|', txt).strip('|')
    return txt


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--audio', default=str(ROOT/'first65.wav'))
    ap.add_argument('--out', default=str(ROOT/'forced_align.json'))
    ap.add_argument('--model', default='WAV2VEC2_ASR_BASE_960H')
    args = ap.parse_args()
    torch.set_num_threads(8)
    bundle = getattr(torchaudio.pipelines, args.model)
    labels = bundle.get_labels()
    label_to_idx = {c: i for i, c in enumerate(labels)}
    model = bundle.get_model().eval()
    t0 = time.time()
    print('model loaded', round(time.time()-t0, 1), flush=True)
    wav, sr = sf.read(args.audio, dtype='float32')
    if wav.ndim > 1:
        wav = wav.mean(axis=1)
    results = []
    for lid, text, align_text, ws, we in LINES:
        a = int(max(0, ws)*sr); b = int(min(len(wav)/sr, we)*sr)
        seg = wav[a:b]
        wav16 = torch.from_numpy(seg).float().unsqueeze(0)
        wav16 = torchaudio.functional.resample(wav16, sr, 16000)
        wav16 = (wav16 - wav16.mean()) / (wav16.std() + 1e-7)
        with torch.inference_mode():
            emissions, _ = model(wav16)
        logp = torch.log_softmax(emissions[0].float(), dim=-1)
        # Build token stream with mapping to word index
        at = normalize_text(align_text)
        words = align_text.split()
        # Build sequential chars and word indices
        toks = []; tok_word = []; tok_char = []
        wi = 0; pos_in_word = 0
        for ch in at:
            if ch == '|':
                wi += 1; pos_in_word = 0
                toks.append(label_to_idx['|']); tok_word.append(-1); tok_char.append('|')
            else:
                toks.append(label_to_idx[ch]); tok_word.append(wi); tok_char.append(ch)
                pos_in_word += 1
        target = torch.tensor([toks], dtype=torch.int32)
        al, sc = F.forced_align(logp.unsqueeze(0), target, blank=0)
        al = al[0].cpu().numpy(); sc = sc[0].cpu().numpy()
        spans = F.merge_tokens(torch.from_numpy(al), torch.from_numpy(sc).exp())
        ratio = (we - ws) / emissions.shape[1]
        # spans are in order of target tokens; note repeated chars may produce... one per target token
        chars = []
        word_spans = {}
        si = 0
        # merge_tokens returns list same length as targets (one span per target)
        for idx, sp in enumerate(spans):
            if idx >= len(toks):
                break
            st = ws + sp.start * ratio
            en = ws + sp.end * ratio
            w = tok_word[idx]
            ch = tok_char[idx]
            chars.append({'ch': ch, 'start': round(float(st), 3), 'end': round(float(en), 3), 'score': round(float(sp.score), 3), 'word': w})
            if w >= 0:
                if w not in word_spans:
                    word_spans[w] = {'start': st, 'end': en, 'score_sum': 0.0, 'n': 0, 'chars': ''}
                word_spans[w]['end'] = en
                word_spans[w]['score_sum'] += float(sp.score)
                word_spans[w]['n'] += 1
                word_spans[w]['chars'] += ch
        out_words = []
        for w in sorted(word_spans):
            item = word_spans[w]
            out_words.append({
                'text': words[w] if w < len(words) else '?',
                'start': round(float(item['start']), 3), 'end': round(float(item['end']), 3),
                'conf': round(float(item['score_sum']/max(1,item['n'])), 3),
            })
        mean_conf = float(np.mean([w['conf'] for w in out_words])) if out_words else 0
        results.append({'id': lid, 'text': text, 'align_text': align_text, 'window': [ws, we], 'words': out_words, 'chars': chars, 'mean_conf': round(mean_conf, 3), 'frames': int(emissions.shape[1]), 'frame_sec': round(ratio, 5)})
        print(f"{lid} meanconf={mean_conf:.2f}: " + ' | '.join(f"{w['text']}@{w['start']:.2f}-{w['end']:.2f}" for w in out_words), flush=True)
    out = {'method': f'torchaudio {args.model} CTC forced alignment', 'audio': args.audio, 'frame_sec': 0.02, 'lines': results}
    Path(args.out).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    print('saved', args.out, 'elapsed', round(time.time()-t0, 1))

if __name__ == '__main__':
    main()
