import numpy as np, soundfile as sf, librosa, json
from pathlib import Path
from scipy.signal import find_peaks
ROOT = Path(__file__).resolve().parent
y, sr = sf.read(str(ROOT/'first65.wav'), dtype='float32')
ym = y.mean(axis=1)
print('shape', y.shape, 'sr', sr, 'dur', len(ym)/sr, 'peak', np.abs(ym).max())
# RMS by second
for s in range(0, 61, 5):
    seg = ym[int(s*sr):int(min(s+5,65)*sr)]
    print(f'{s:02d}-{s+5:02d}s rms={np.sqrt(np.mean(seg**2)):.4f} peak={np.abs(seg).max():.3f}')

hop=64 # 1.333ms at 48k
n_fft=4096
S = np.abs(librosa.stft(ym, n_fft=n_fft, hop_length=hop, win_length=2048))
freqs = librosa.fft_frequencies(sr=sr, n_fft=n_fft)
times = librosa.frames_to_time(np.arange(S.shape[1]), sr=sr, hop_length=hop)
env = librosa.onset.onset_strength(S=librosa.amplitude_to_db(S, ref=np.max), sr=sr, hop_length=hop, aggregate=np.median)
T = 60.0
mask = times < T
env = env[mask]; times = times[mask]
print('env len', len(env), 'hop time', hop/sr)

def comb_score(bpm, offset, env, times, harmonics=(1,)):
    # sum envelope at grid points; interpolate
    period=60.0/bpm
    grid = np.arange(offset, T, period)
    grid = grid[(grid>=0)&(grid<T)]
    vals = np.interp(grid, times, env)
    return vals.mean(), len(grid), vals

# coarse search
best=[]
for bpm in np.arange(125.0, 136.0, 0.01):
    for off in np.arange(0.0, 60.0/bpm, 0.004):
        sc, n, vals = comb_score(bpm, off, env, times)
        best.append((sc,bpm,off,n))
best.sort(reverse=True)
print('top coarse comb:')
for b in best[:15]: print(tuple(round(x,4) if isinstance(x,float) else x for x in b))
# refine around best
_,b0,o0,_=best[0]
for step in [0.001, 0.0001]:
    cand=[]
    for bpm in np.arange(b0-0.05,b0+0.05,step*0.1):
        for off in np.arange(o0-0.02,o0+0.02,step):
            sc,n,vals=comb_score(bpm,off,env,times)
            cand.append((sc,bpm,off))
    cand.sort(reverse=True)
    sc,b0,o0=cand[0]
    print('refine',round(sc,4),round(b0,5),round(o0,5))
# optimize bpm using best phase per bpm
print('fine bpm profile:')
for bpm in np.arange(b0-0.02,b0+0.0201,0.002):
    # optimal offset via scanning
    offs=np.arange(0,60.0/bpm,0.001)
    scores=[]
    for off in offs:
        sc,_,_=comb_score(bpm,off,env,times)
        scores.append(sc)
    i=int(np.argmax(scores))
    print(f'{bpm:.4f} best_off={offs[i]:.4f} score={scores[i]:.2f}')

# print librosa onsets first 20 s
on = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=hop, units='time', backtrack=False, delta=0.1, wait=10)
print('some strong onset peaks < 15s:', np.round(on[on<15],3).tolist())
# band envs for kick, snare, hat at hop
bands={'sub':(30,100),'lowmid':(100,250),'mid':(300,3000),'hi':(5000,14000)}
E={}
for name,(lo,hi) in bands.items():
    m=(freqs>=lo)&(freqs<hi)
    E[name]=np.sqrt(np.mean(S[m]**2,axis=0))[:len(times)]
# print peaks times first 16s for kick
for name in ['sub','hi']:
    x=E[name]; x=x/np.percentile(x[:int(60/ (hop/sr))],99)
    pk,_=find_peaks(x, height=0.35, distance=int(0.1*sr/hop))
    print(name, 'peaks<16s', np.round(times[pk][times[pk]<16],3).tolist())
np.savez(ROOT/'_explore_env.npz', times=times, hop=hop, env=env, **{k:v for k,v in E.items()})
