import numpy as np, librosa, json
from pathlib import Path
from scipy.signal import find_peaks
ROOT=Path(__file__).resolve().parent
d=np.load(ROOT/'_explore_env.npz')
times=d['times']; env=d['env']; sub=d['sub']; hi=d['hi']; lowmid=d['lowmid']; mid=d['mid']
# normalize
def norm(x): return x/(np.percentile(x,99)+1e-9)
envn=norm(env); subn=norm(sub); hin=norm(hi)
pk,_=find_peaks(envn, height=0.2, distance=int(0.08/ (times[1]-times[0])))
print('raw onset_strength peaks < 8s:', [(round(float(times[i]),3),round(float(envn[i]),2)) for i in pk if times[i]<8])
for t in [0.1,0.33,0.56,0.79,1.02,1.25,1.48,1.71,1.94,2.18,2.41,2.63,2.87,3.09,3.33,3.55,3.79,4.02]:
    i=int(round(t/(times[1]-times[0])))
    print(f't={t:.2f} env={envn[i]:.2f} sub={subn[i]:.2f} hi={hin[i]:.2f}')
# score profiles at bpm 130.0, offset grid 0.10 vs 0.33
for bpm,off in [(130.0,0.10),(130.0,0.33),(130.0,0.09),(130.8,0.10),(130.8,0.33),(130.0,0.56),(130.0,0.40)]:
    per=60/bpm; grid=np.arange(off,60,per)
    vals=np.interp(grid,times,envn)
    print(f'bpm={bpm} off={off} mean={vals.mean():.3f} median={np.median(vals):.3f} firstgrid={np.round(grid[:8],2)}')
# high-res onset peaks with timestamps and onset envelope in local neighborhood around 0-2s
for i in range(0, min(len(times), int(2.0/(times[1]-times[0]))), 15):
    if envn[i]>0.1: print('row',round(float(times[i]),3),round(float(envn[i]),2),round(float(subn[i]),2),round(float(hin[i]),2))
