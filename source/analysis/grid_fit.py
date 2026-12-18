import json, numpy as np
from pathlib import Path
R = Path(__file__).resolve().parent
F = json.loads((R/'audio_features.json').read_text())
b = np.array(F['beats'])
# fit grid to beats 1.24..59.86
bb = b[(b>=1.0)&(b<=60.0)]
n = np.round((bb-bb[0])/np.median(np.diff(bb))).astype(int)
A = np.vstack([np.ones(len(n)), n]).T
coef, *_ = np.linalg.lstsq(A, bb, rcond=None)
off, per = coef
print('fit offset, period, bpm:', off, per, 60/per)
res = bb - (off + n*per)
print('residual ms: mean %.1f std %.1f max %.1f' % (res.mean()*1000, res.std()*1000, np.abs(res).max()*1000))
# print downbeat candidates every 4 beats from grid starting at offset
for k in range(0, 132):
    t = off + k*per
    if t < 0 or t > 60: continue
    if k % 4 == 0:
        print('bar %2d: %.3f' % (k//4, t))
# onsets low-band peaks
# use low db and high db to identify hit strength at beat positions
t = np.array(F['times']); low = np.array(F['low_db']); high = np.array(F['high_db']); rms=np.array(F['rms_db'])
def val_at(arr, tt, w=0.035):
    m = (t>=tt-w)&(t<=tt+w)
    return float(arr[m].max()) if m.any() else -99
print('\nbeat strengths (grid fitted):')
for k in range(0, 131):
    tt = off + k*per
    if tt > 60: break
    if k%4==0:
        print('--- bar %d (t=%.3f) low %.1f high %.1f rms %.1f' % (k//4, tt, val_at(low,tt), val_at(high,tt), val_at(rms,tt)))
    # print every beat compact
    print('%5.2f:%4.0f/%4.0f' % (tt, val_at(low,tt), val_at(high,tt)), end='  ')
    if k%4==3: print()
# rms per second
print('\nRMS per 0.5s:')
for s in np.arange(0,60,0.5):
    m=(t>=s)&(t<s+0.5)
    print('%4.1f:%5.1f' % (s, rms[m].mean()), end=' | ')
    if int(s*2)%8==7: print()
