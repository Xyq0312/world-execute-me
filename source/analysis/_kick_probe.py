import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, hilbert, find_peaks
from pathlib import Path
ROOT=Path(__file__).resolve().parent
y,sr=sf.read(str(ROOT/'first65.wav'),dtype='float32'); ym=y.mean(axis=1)
# bandpasses, zero phase
def env_band(lo,hi,order=4):
    sos=butter(order,[lo/(sr/2),hi/(sr/2)],btype='band',output='sos')
    x=sosfiltfilt(sos,ym)
    return np.abs(hilbert(x))
def rms_env(ms=3,hop_ms=1):
    w=int(sr*ms/1000); h=int(sr*hop_ms/1000)
    e=np.sqrt(np.convolve(ym**2,np.ones(w)/w,mode='same'))[::h]
    return e, np.arange(len(e))*hop_ms/1000
low=env_band(35,140,4); hi=env_band(3000,12000,4); mid=env_band(200,2500,4)
# smooth env with 2ms moving average
def smooth(x,ms=2):
    w=int(sr*ms/1000); return np.convolve(x,np.ones(w)/w,mode='same')
lows=smooth(low,2); his=smooth(hi,4); mids=smooth(mid,3)
# kick detection on low envelope
pk,_=find_peaks(lows,height=np.percentile(lows,90)*0.35,distance=int(0.30*sr))
print('low env peaks:',round(len(pk),1))
# restrict to local max in each expected beat neighborhood for a global fit
# print fine low envelope around first kick
for center in [0.33,0.79,1.25,1.71,4.02,13.71,15.09,15.54,29.85,44.63,59.40]:
    a=int((center-0.08)*sr); b=int((center+0.12)*sr)
    seg=lows[a:b]; pkv=seg.max(); i=np.argmax(seg)+a
    # threshold crossings relative to local peak & local baseline
    base=np.percentile(lows[int((center-0.3)*sr):int((center-0.15)*sr)],20)
    th=base+0.1*(pkv-base); th2=base+0.25*(pkv-base); th5=base+0.5*(pkv-base)
    def cross(thr):
        idx=np.where(lows[i-int(0.12*sr):i+1]>=thr)[0]
        return (i-int(0.12*sr)+idx[0])/sr if len(idx) else np.nan
    print(f'center {center:.2f}: peak={i/sr:.4f} val={pkv:.4f} base={base:.4f} cross10={cross(th):.4f} cross25={cross(th2):.4f} cross50={cross(th5):.4f}')
# raw waveform start
print('first samples envelope full band:')
env3,t3=rms_env(5,1)
for t in np.arange(0.0,0.5,0.02):
    i=int(round(t*1000)); print(f'{t:.3f} rms={env3[max(0,i-2):i+3].max():.4f}')
