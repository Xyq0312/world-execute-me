import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, hilbert, find_peaks
from pathlib import Path
ROOT=Path(__file__).resolve().parent
y,sr=sf.read(str(ROOT/'stems/htdemucs_ft/drums.wav'),dtype='float32'); y=y.mean(axis=1) if y.ndim>1 else y
sos=butter(3,[35/(sr/2),130/(sr/2)],btype='band',output='sos')
e=np.abs(hilbert(sosfiltfilt(sos,y)))
w=int(sr*0.002); e=np.convolve(e,np.ones(w)/w,mode='same')
# initial period estimate 60/130
per=60/130; off0=0.30
# find local peaks in +-50ms around each predicted beat
peaks=[]; ks=[]
for k in range(0,131):
    c=off0+k*per
    if c>60: break
    a=int((c-.07)*sr); b=int((c+.08)*sr)
    seg=e[a:b]; i=a+int(np.argmax(seg)); val=seg.max()
    if val < 0.45: continue
    # parabolic refine
    if 0<i<len(e)-1:
        y0,y1,y2=e[i-1],e[i],e[i+1]; d=(y0-y2)/(2*(y0-2*y1+y2)) if (y0-2*y1+y2)!=0 else 0
    else: d=0
    peaks.append((k,(i+d)/sr,val)); ks.append(k)
ks=np.array(ks); pk=np.array([p[1] for p in peaks])
# robust iterative fit, removing outliers
keep=np.ones(len(ks),bool)
for _ in range(4):
    A=np.vstack([np.ones(keep.sum()),ks[keep]]).T
    coef=np.linalg.lstsq(A,pk[keep],rcond=None)[0]
    res=pk-(coef[0]+coef[1]*ks)
    keep=np.abs(res)<0.025
print(f'kick peak fit: offset={coef[0]:.5f} period={coef[1]:.7f} bpm={60/coef[1]:.5f} n={keep.sum()}/{len(ks)} residual_std={res[keep].std()*1000:.2f}ms max={np.abs(res[keep]).max()*1000:.2f}ms')
print('residuals by beat:', [(int(k),round(float(r*1000),1)) for k,r in zip(ks,res) if abs(r)>0.012][:30])
# attack onset based on fraction of peak above preceding valley
att=[]
for k,pt,val in peaks:
    i=int(pt*sr); a=int((pt-.06)*sr)
    seg=e[a:i+1]; pv=seg.max(); base=np.percentile(seg[:max(5,int(.025*sr))],20)
    th=base+0.25*(pv-base)
    idx=np.where(seg>=th)[0]
    st=(a+idx[0])/sr if len(idx) else np.nan
    att.append((k,st,pt,pv,base))
att=np.array(att)
# fit attack times using same keep
ks2=att[:,0].astype(int); at=att[:,1]
# remove weird attacks far from peaks
ok=np.abs(at-(coef[0]+coef[1]*ks2))<0.06
for _ in range(3):
    A=np.vstack([np.ones(ok.sum()),ks2[ok]]).T
    c2=np.linalg.lstsq(A,at[ok],rcond=None)[0]
    res2=at-(c2[0]+c2[1]*ks2); ok=np.abs(res2)<0.025
print(f'kick onset(25%) fit: offset={c2[0]:.5f} period={c2[1]:.7f} bpm={60/c2[1]:.5f} n={ok.sum()}/{len(ks2)} residual_std={res2[ok].std()*1000:.2f}ms max={np.abs(res2[ok]).max()*1000:.2f}ms')
print('first 10 beat peak/attack:', [(int(k),round(float(p),3),round(float(a),3)) for k,p,a in zip(att[:10,0],att[:10,2],att[:10,1])])
print('beat peaks around gaps:', [(int(k),round(float(p),3)) for k,p,_ in peaks[28:36]])
print('late:', [(int(k),round(float(p),3)) for k,p,_ in peaks[-12:]])
# print all attack deviations from chosen grid for accent analysis later
np.savez(ROOT/'_kick_fit.npz',ks=ks,peaks=pk,ks2=ks2,att=at,coef=coef,c2=c2,ok=ok)
