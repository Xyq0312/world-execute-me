import numpy as np, soundfile as sf, librosa
y,sr=sf.read('work/analysis/vocals48k.wav',dtype='float32'); y=y if y.ndim==1 else y.mean(axis=1)
hop=256; S=np.abs(librosa.stft(y,n_fft=2048,hop_length=hop)); f=librosa.fft_frequencies(sr=sr,n_fft=2048); t=librosa.frames_to_time(np.arange(S.shape[1]),sr=sr,hop_length=hop)
# vocal formant emphasis 300-4500
m=(f>=300)&(f<4500); e=np.sqrt(np.mean(S[m]**2,axis=0)); db=20*np.log10(np.maximum(e,1e-7)); db-=db.max()
k=int(0.05*sr/hop); ds=np.convolve(db,np.ones(k)/k,'same')
for thr in [-26,-22,-18]:
    on=ds>thr; segs=[]; i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and on[j]: j+=1
            if t[j-1]-t[i]>0.10: segs.append((round(float(t[i]),2),round(float(t[j-1]),2)))
            i=j
        else: i+=1
    print('thr',thr, segs[:70])
# print smoothed energy sampled at 50ms around 0-15, 29-45, 44-60
print('\nEnergy dips (local minima below -18):')
from scipy.signal import find_peaks
mins,_=find_peaks(-ds,distance=int(0.12*sr/hop),height=18)
print([(round(float(t[i]),2),round(float(ds[i]),1)) for i in mins if t[i]<60])
