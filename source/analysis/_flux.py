import numpy as np, soundfile as sf, librosa
from scipy.signal import find_peaks
y,sr=sf.read('work/analysis/vocals48k.wav',dtype='float32'); y=y if y.ndim==1 else y.mean(axis=1)
hop=240
# spectral flux on vocal stem, restrict frequencies 250-6000
S=np.abs(librosa.stft(y,n_fft=2048,hop_length=hop)); f=librosa.fft_frequencies(sr=sr,n_fft=2048); t=librosa.frames_to_time(np.arange(S.shape[1]),sr=sr,hop_length=hop)
m=(f>=250)&(f<6000); S=S[m]; f=f[m]
# log-compressed flux
L=np.log1p(10*S)
flux=np.maximum(np.diff(L,axis=1,prepend=L[:,:1]),0).sum(axis=0)
flux=np.convolve(flux,np.ones(3)/3,'same'); flux/=flux.max()
peaks,props=find_peaks(flux,distance=int(0.12*sr/hop),height=0.05,prominence=0.025)
print('onsets 0-15:')
print(' '.join(f'{t[i]:.2f}({flux[i]:.2f})' for i in peaks if t[i]<15.2))
print('\nonsets 29-45:')
print(' '.join(f'{t[i]:.2f}({flux[i]:.2f})' for i in peaks if 29<t[i]<45.2))
print('\nonsets 44-60:')
print(' '.join(f'{t[i]:.2f}({flux[i]:.2f})' for i in peaks if 44<t[i]<60))
# RMS envelope detailed around 0-15.2 at 40ms
rms=librosa.feature.rms(y=y,frame_length=1024,hop_length=hop)[0]; db=20*np.log10(np.maximum(rms,1e-7)); db-=db.max()
print('\nRMS dB (10ms hop via interpolation) every 50ms 0-15:')
for s in np.arange(0,15.2,0.5):
    m2=(t>=s)&(t<s+0.5); print(f'{s:4.1f}:{db[m2].mean():5.1f}', end=' ')
print('\n')
