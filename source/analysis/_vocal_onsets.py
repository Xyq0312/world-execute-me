import numpy as np, soundfile as sf, librosa
from scipy.signal import find_peaks
y,sr=sf.read('work/analysis/vocals48k.wav',dtype='float32'); y=y if y.ndim==1 else y.mean(axis=1)
hop=256; S=np.abs(librosa.stft(y,n_fft=2048,hop_length=hop)); f=librosa.fft_frequencies(sr=sr,n_fft=2048); t=librosa.frames_to_time(np.arange(S.shape[1]),sr=sr,hop_length=hop)
m=(f>=200)&(f<5000); e=np.sqrt(np.mean(S[m]**2,axis=0)); db=20*np.log10(np.maximum(e,1e-7)); db-=db.max()
# smooth 30ms
k=int(0.03*sr/hop); ds=np.convolve(db,np.ones(k)/k,'same')
# print voiced intervals where ds > -30 dB
thr=-32
on=ds>thr
segs=[]; i=0
while i<len(on):
    if on[i]:
        j=i
        while j<len(on) and on[j]: j+=1
        if t[j-1]-t[i]>0.08: segs.append((round(float(t[i]),3),round(float(t[j-1]),3), round(float(ds[i:j].max()),1)))
        i=j
    else:i+=1
print('voiced segments (thr -32):')
print(segs)
# higher resolved onset: diff of smoothed db, peaks
d=np.diff(np.convolve(np.maximum(ds,-45),np.ones(5)/5,'same'))
d=np.maximum(d,0)
peaks,_=find_peaks(d,distance=int(0.16*sr/hop),height=1.5)
print('\nonset peaks in 20-60:')
print([(round(float(t[i]),2),round(float(d[i]),1),round(float(ds[i]),1)) for i in peaks if 20<t[i]<60])

