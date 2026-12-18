import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, hilbert, find_peaks
from pathlib import Path
ROOT=Path(__file__).resolve().parent
y,sr=sf.read(str(ROOT/'stems/htdemucs_ft/drums.wav'),dtype='float32'); y=y.mean(axis=1) if y.ndim>1 else y
print('drums sr',sr,'dur',len(y)/sr,'rms',np.sqrt(np.mean(y**2)))
def env_band(lo,hi,order=3,ms=2):
    sos=butter(order,[lo/(sr/2),hi/(sr/2)],btype='band',output='sos')
    x=sosfiltfilt(sos,y)
    e=np.abs(hilbert(x)).astype(np.float32)
    w=max(1,int(sr*ms/1000)); return np.convolve(e,np.ones(w)/w,mode='same')
def env_hi(lo,hi,order=3,ms=1):
    return env_band(lo,hi,order,ms)
bands={'kick':env_band(35,130,3,2),'snare':env_band(140,400,3,2),'snarehi':env_band(1200,5000,3,2),'hat':env_band(6000,15000,3,1)}
# highpass full-band transient energy derivative?
for n,e in bands.items():
    print(n,'max',e.max(),'p99',np.percentile(e,99),'mean',e.mean())
# Peak detect and list first 20s
for n in ['kick','snare','snarehi','hat']:
    e=bands[n]; thr=np.percentile(e,95)*0.5
    pk,props=find_peaks(e,height=thr,distance=int(.09*sr))
    print('\n',n,'peaks<16s',[(round(float(i/sr),3),round(float(e[i]/e.max()),2)) for i in pk if i/sr<16])
# Evaluate beat grid: sample env at grid points. Search offset/period.
cand_off=np.arange(0.25,0.42,0.0005); per=60/130.0
print('offset grid score (kick env max in +-15ms):')
for off in [0.31,0.315,0.32,0.325,0.33,0.335,0.34,0.345,0.35]:
    grid=off+np.arange(0,130)*per; grid=grid[grid<60]
    vals=[]
    for tt in grid:
        a=int((tt-.02)*sr); b=int((tt+.03)*sr); vals.append(bands['kick'][a:b].max())
    print(f'off={off:.3f} mean={np.mean(vals):.3f} count>0.3={np.sum(np.array(vals)>0.3)}')
np.savez(ROOT/'_drums_env.npz',sr=sr,**bands)
