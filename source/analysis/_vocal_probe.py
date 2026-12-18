import numpy as np, soundfile as sf, librosa
from pathlib import Path
from scipy.signal import find_peaks
ROOT=Path(__file__).resolve().parent
y,sr=sf.read(str(ROOT/'vocals48k.wav'),dtype='float32')
hop=240; nfft=2048
S=np.abs(librosa.stft(y,n_fft=nfft,hop_length=hop,win_length=1024))
freqs=librosa.fft_frequencies(sr=sr,n_fft=nfft)
t=librosa.frames_to_time(np.arange(S.shape[1]),sr=sr,hop_length=hop)
P=S**2
def band(lo,hi): return np.sqrt(P[(freqs>=lo)&(freqs<hi)].sum(axis=0))
rms=band(80,10000); low=band(80,300); mid=band(300,3000); high=band(3000,12000)
def db(x): return 20*np.log10(np.maximum(x,1e-7))
rmsdb=db(rms); rmsdb-=rmsdb.max()
# onset strength from vocal stem
env=librosa.onset.onset_strength(S=librosa.amplitude_to_db(S,ref=np.max),sr=sr,hop_length=hop,aggregate=np.median)
onsets=librosa.onset.onset_detect(onset_envelope=env,sr=sr,hop_length=hop,units='time',delta=0.05,wait=8,backtrack=False)
print('onsets count',len(onsets))
# save feature arrays
np.savez(ROOT/'_vocal_feat.npz',t=t,rmsdb=rmsdb,rms=rms,low=low,mid=mid,high=high,env=env,onsets=onsets)
# print compact contour for each whisper/line start candidate
starts=[0.0,1.84,3.90,5.34,7.56,10.40,11.16,12.88,29.56,31.34,33.38,34.94,37.24,38.74,40.82,42.26,43.96,46.22,47.52,49.58,50.52,51.36,53.60,55.00,56.88,57.92,58.96]
for st in starts:
    a=max(0,st-0.30); b=st+0.80
    m=(t>=a)&(t<=b)
    print(f'\n=== around {st:.2f}s ({a:.2f}-{b:.2f})')
    # print every 20ms max/mean rmsdb and high/mid
    for tt in np.arange(a,b+1e-6,0.04):
        mm=(t>=tt-0.02)&(t<tt+0.02)
        if mm.any():
            print(f'{tt:5.2f} {rmsdb[mm].mean():6.1f} {"#"*max(0,int((rmsdb[mm].mean()+45)/2))}')
