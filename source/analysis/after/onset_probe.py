"""For each CTC word (sentence first word, keywords), suggest an acoustic onset from the vocal-stem energy:
 find the local energy valley before the CTC start, then the first rise >= 4 dB above it."""
import json
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent
vf = np.load(ROOT / 'vocal_feats.npz'); tt = vf['t']; db = vf['db40']; hi = vf['hi_s']

def idx(t): return int(np.clip(round(t / 0.0025), 0, len(tt) - 1))

def acoustic(c, back=0.45, fwd=0.10):
    """Return (valley_t, valley_db, onset_t, onset_db, hi_peak_t, hi_peak)."""
    a = idx(c - back); b = idx(c + fwd)
    seg = db[a:b + 1]
    # valley: min of db40 in [c-back, c-0.02] region (to avoid locking onto post-onset dips)
    z = idx(c - 0.02); s = z - a
    if s < 3: s = 3
    vi = int(np.argmin(seg[:s])); v = float(seg[vi]); vt = float(tt[a + vi])
    # onset: first frame after valley where db rises >= valley+4 dB and stays above valley+2 for 20ms
    onset = c; ok = False
    for i in range(vi, len(seg)):
        if seg[i] >= v + 4 and seg[min(i + 8, len(seg) - 1)] >= v + 2:
            onset = float(tt[a + i]); ok = True; break
    # hi peak between valley and c+0.1
    h = idx(c + 0.12); hs = hi[a:h + 1]
    hp = int(np.argmax(hs)); hpv = float(hs[hp]); hpt = float(tt[a + hp])
    return (round(vt, 3), round(v, 1), round(onset, 3) if ok else None, round(float(seg[min(vi + 1, len(seg) - 1)]), 1), round(hpt, 3), round(hpv, 1))

def main():
    base = json.loads((ROOT / 'forced_align_blocks_base.json').read_text(encoding='utf-8'))
    large = json.loads((ROOT / 'forced_align_blocks_large.json').read_text(encoding='utf-8'))
    def flat(doc):
        out = {}
        for blk in doc['blocks']:
            for pl in blk['lines']:
                out[pl['line_id']] = pl['words']
        return out
    B = flat(base); L = flat(large)
    print('line  word            base    large   | valley(t,db) onset  hi_peak(t,val)')
    for lid in [f'L{i:02d}' for i in range(26, 80)]:
        bw = B.get(lid, []); lw = L.get(lid, [])
        if not bw or not lw: continue
        for wi in range(len(lw)):
            if wi >= len(bw): break
            w = lw[wi]['text']; c = lw[wi]['start']; cb = bw[wi]['start']
            if wi == 0 or w.upper() in ('STIMULATIONS','SATISFACTION','VIBRATIONS','COMPLETION','ISOLATION','FRAGMENTS','DISHEARTENED','EXECUTION','NUTRIENTS','ANTIOXIDANTS','ENJOYMENT','EXISTENCE','ILLEGAL','ARGUMENTS','LO-O-OVE','EIN','DOS','TROIS','NE','FEM','LIU','SIMULATION','TRANCE'):
                ac = acoustic(c)
                print(f'{lid} {w:12s} {cb:6.2f} {c:6.2f} | valley {ac[0]:6.2f}/{ac[1]:5.1f}  onset {ac[2]}  hi {ac[4]:6.2f}/{ac[5]:5.1f}')

if __name__ == '__main__':
    main()
