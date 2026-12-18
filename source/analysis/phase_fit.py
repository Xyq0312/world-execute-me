import json, numpy as np, soundfile as sf, librosa
from pathlib import Path
from scipy.signal import find_peaks
R = Path(__file__).resolve().parent
y, sr = sf.read(str(R/'first60.wav'), dtype='float32'); y = y.mean(axis=1)
hop = 128
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop))
freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
t = librosa.frames_to_time(np.arange(S.shape[1]), sr=sr, hop_length=hop)
def band(lo,hi):
    m=(freqs>=lo)&(freqs<hi); return np.sqrt(np.mean(S[m]**2,axis=0))
low=band(30,130); high=band(3500,12000); mid=band(130,3500)
def on(x):
    d=20*np.log10(np.maximum(x,1e-8)); d=np.convolve(d,np.ones(3)/3,'same'); return np.maximum(np.diff(d,prepend=d[0]),0)
lo=on(low); hi=on(high); mi=on(mid)
# normalize each section
def search(env, a, b, periods):
    m=(t>=a)&(t<b); e=env[m]; tt=t[m]; e=e/(e.std()+1e-9)
    best=[]
    for per in periods:
        # phase grid
        for ph in np.arange(0, per, 0.002):
            g=np.arange(ph, b, per); g=g[(g>=a)&(g<b)]
            idx=np.searchsorted(tt,g); idx=np.clip(idx,0,len(tt)-1)
            score=e[idx].mean()
            best.append((score, per, ph))
    best.sort(reverse=True)
    return best[:8]
periods=np.arange(0.44,0.48,0.0002)
for name,env in [('low',lo),('high',hi),('mid',mi),('mix',lo+hi+mi)]:
    print('\n',name)
    for a,b in [(0,15),(15,29.5),(29.5,44.5),(44.5,60)]:
        best=search(env,a,b,periods)
        print(f'  {a}-{b}:', ['score %.2f per %.4f bpm %.1f ph %.3f' % (s, p, 60/p, ph) for s,p,ph in best[:3]])
# global mix
print('\nGLOBAL mix', [('score %.2f per %.4f bpm %.1f ph %.3f' % (s,p,ph)) for s,p,ph in search(lo+hi+mi,0,60,periods)[:6]])
# print best grid 130 bpm variants and high/lo peaks
per=60/130
for ph in [0.0, 0.1, 0.2, 0.3, 0.4]:
    g=np.arange(ph,60,per)
    idx=np.clip(np.searchsorted(t,g),0,len(t)-1)
    print('ph %.2f high %.2f low %.2f mid %.2f' % (ph,hi[idx].mean(),lo[idx].mean(),mi[idx].mean()))
