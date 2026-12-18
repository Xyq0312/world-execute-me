import numpy as np, soundfile as sf
from pathlib import Path
from scipy.signal import stft
ROOT=Path(__file__).resolve().parent
off=0.320; per=0.4615521
sr=44100
stems={}
for n in ['vocals','drums','bass','other']:
    y,sr=sf.read(str(ROOT/'stems/htdemucs_ft'/(n+'.wav')),dtype='float32'); stems[n]=y.mean(axis=1) if y.ndim>1 else y
N=int(round(per*sr))  # ~20356 samples
def band_rms(x,lo,hi):
    f,t,Z=stft(x,fs=sr,nperseg=2048,noverlap=1536)
    m=(f>=lo)&(f<hi); return np.sqrt(np.mean(np.abs(Z[m])**2,axis=0)),t
# per-beat RMS bands
def bt(k): return off+k*per
feat={}
for n in stems:
    feats=[]
    for k in range(131):
        s=bt(k)
        if s>=60: break
        a=int(max(0,s-0.01)*sr); b=int(min(65,s+0.16)*sr)
        x=stems[n][a:b]
        feats.append(20*np.log10(np.sqrt(np.mean(x**2))+1e-8))
    feat[n]=np.array(feats)
# bass pitch via autocorrelation / FFT peak in each beat
def bass_f0(k):
    s=bt(k); a=int(max(0,s)*sr); b=int(min(65,s+0.30)*sr); x=stems['bass'][a:b]
    if len(x)<2048: return 0,0
    x=x*np.hanning(len(x)); F=np.abs(np.fft.rfft(x, n=2**17)); fr=np.fft.rfftfreq(2**17,1/sr)
    m=(fr>=35)&(fr<=250); Fm=F[m]; fm=fr[m]
    # harmonic product-ish: pick strongest, then note
    idx=np.argmax(Fm); f0=float(fm[idx]);
    midi=69+12*np.log2(f0/440); names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
    note=names[int(round(midi))%12]+str(int(round(midi))//12-1)
    return f0,note
# chroma per beat from other+bass
def chroma_vec(k, names=['other','bass']):
    s=bt(k); a=int(max(0,s)*sr); b=int(min(65,s+0.4)*sr)
    # use FFT of whole beat
    out=np.zeros(12)
    for n in names:
        x=stems[n][a:b]
        if len(x)<1024: continue
        x=x*np.hanning(len(x)); F=np.abs(np.fft.rfft(x,n=65536)); fr=np.fft.rfftfreq(65536,1/sr)
        m=(fr>=60)&(fr<=2000)
        midi=69+12*np.log2(fr[m]/440); pc=np.round(midi).astype(int)%12
        for p in range(12): out[p]+=np.sum(F[m][pc==p]**2)
    out/=out.sum()+1e-12
    return out
chromas=np.array([chroma_vec(k) for k in range(131)])
names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
print('k  t      mod4 | kick  midhi high | bassdB otherdB vocdB | bass_note | chroma_top')
# compute spectral band per beat directly on drums with filters
from scipy.signal import butter,sosfiltfilt
def band_env(x,lo,hi):
    sos=butter(3,[lo/(sr/2),hi/(sr/2)],btype='band',output='sos'); z=sosfiltfilt(sos,x); return z
drm=stems['drums']; kicksig=band_env(drm,35,130); hh=band_env(drm,7000,15000); snr=band_env(drm,1200,5000)
for k in range(0,131):
    s=bt(k)
    if s>=60: break
    a=int(max(0,s-0.015)*sr); b=int(min(65,s+0.12)*sr)
    kd=20*np.log10(np.sqrt(np.mean(kicksig[a:b]**2))+1e-8); hd=20*np.log10(np.sqrt(np.mean(hh[a:b]**2))+1e-8); sd=20*np.log10(np.sqrt(np.mean(snr[a:b]**2))+1e-8)
    f0,note=bass_f0(k); top=np.argsort(chromas[k])[::-1][:3]
    print(f'{k:3d} {s:6.3f} {k%4} | {kd:5.1f} {sd:5.1f} {hd:5.1f} | {feat["bass"][k]:5.1f} {feat["other"][k]:5.1f} {feat["vocals"][k]:5.1f} | {note:4s} | {" ".join(names[i] for i in top)}')
np.savez(ROOT/'_bar_feats.npz',chromas=chromas,feat=feat)
