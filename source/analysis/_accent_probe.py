import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, hilbert, find_peaks
from pathlib import Path
ROOT=Path(__file__).resolve().parent
y,sr=sf.read(str(ROOT/'stems/htdemucs_ft/drums.wav'),dtype='float32'); y=y.mean(axis=1) if y.ndim>1 else y
off=0.320; per=0.4615521
def env(lo,hi,order=3,ms=2):
    sos=butter(order,[lo/(sr/2),hi/(sr/2)],btype='band',output='sos'); e=np.abs(hilbert(sosfiltfilt(sos,y))); w=max(1,int(sr*ms/1000)); return np.convolve(e,np.ones(w)/w,mode='same')
low=env(35,130); midhi=env(1200,5000); high=env(7000,15000)
ks=[];kick=[];sn=[];hat=[]
for k in range(130):
    b=off+k*per
    if b>=60: break
    def peak(e,wl=0.03,wr=0.07):
        a=int(max(0,b-wl)*sr); z=int(min(len(e),b+wr)*sr); i=a+int(np.argmax(e[a:z])); return i/sr,e[i]
    t1,v1=peak(low); t2,v2=peak(midhi); t3,v3=peak(high)
    ks.append(k); kick.append((t1,v1)); sn.append((t2,v2)); hat.append((t3,v3))
kick=np.array(kick); sn=np.array(sn); hat=np.array(hat)
for name,arr in [('kick',kick),('midhi',sn),('high',hat)]:
    vals=arr[:,1]; print(name,'min/med/max',np.round([vals.min(),np.median(vals),vals.max()],4),'odd_k mean',round(float(vals[np.array(ks)%2==1].mean()),4),'even mean',round(float(vals[np.array(ks)%2==0].mean()),4))
# per-beat table for midhi and high, grouped by mod4
for k in range(0,130,1):
    if k>=80: break
    print(f'{k:3d} {off+k*per:6.2f} m{k%4} kick={kick[k,1]:.2f} midhi={sn[k,1]:.3f} high={hat[k,1]:.3f} | t_sn={sn[k,0]:.3f} t_hat={hat[k,0]:.3f}')
print('--- residual stats')
kick_peak=np.array([p[1] for p in __import__('numpy').load(ROOT/'_kick_fit.npz')['peaks']]); kk=np.load(ROOT/'_kick_fit.npz')['ks']
grid=off+kk*per; res=(kick_peak-grid)*1000; print('kick grid residuals ms mean/std/max',round(res.mean(),2),round(res.std(),2),round(np.abs(res).max(),2))
# snare residual using odd k and grid
odd=np.array(ks)%2==1; rs=(sn[odd,0]-(off+np.array(ks)[odd]*per))*1000; print('midhi odd residual ms mean/std/max',round(rs.mean(),2),round(rs.std(),2),round(np.abs(rs).max(),2))
rh=(hat[:,0]-(off+np.array(ks)*per))*1000; print('high residual ms mean/std/max',round(rh.mean(),2),round(rh.std(),2),round(np.abs(rh).max(),2))
# candidate fills: high-band peaks not near beat; RMS high band around transitions
# print strongest high peaks in 13.8-15.2, 29.2-30.0, 44.0-45.0, 58.0-59.5, and 16-23.5 etc
from scipy.signal import find_peaks
pk,_=find_peaks(high,height=np.percentile(high,97),distance=int(.04*sr))
print('high peaks >=97pct:',[(round(i/sr,3),round(float(high[i]/np.percentile(high,99)),2)) for i in pk if i/sr<60])
