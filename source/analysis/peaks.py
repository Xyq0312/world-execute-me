import json, numpy as np, soundfile as sf, librosa
from pathlib import Path
from scipy.signal import find_peaks
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parent
y, sr = sf.read(str(R/'first65.wav'), dtype='float32'); y = y.mean(axis=1)
hop = 128
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop))
freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
t = librosa.frames_to_time(np.arange(S.shape[1]), sr=sr, hop_length=hop)
def band(lo,hi):
    m=(freqs>=lo)&(freqs<hi); return np.sqrt(np.mean(S[m]**2,axis=0))
low=band(30,130); mid=band(130,600); high=band(4500,12000); vocal=band(300,3500)
def dbn(x):
    d=20*np.log10(np.maximum(x,1e-8)); return d-d.max()
lowd=dbn(low); highd=dbn(high); vd=dbn(vocal); md=dbn(mid)
# onset functions via positive diff of smoothed dB
def onset_env(x, smooth=3):
    x = np.convolve(x, np.ones(smooth)/smooth, mode='same')
    d = np.diff(x, prepend=x[0]); return np.maximum(d, 0)
lo_on = onset_env(lowd, 3); hi_on = onset_env(highd, 3); vo_on = onset_env(vd, 5)
# peaks
lo_peaks,_ = find_peaks(lo_on, distance=int(0.12*sr/hop), height=np.percentile(lo_on, 85))
hi_peaks,_ = find_peaks(hi_on, distance=int(0.09*sr/hop), height=np.percentile(hi_on, 85))
print('LOW peaks (kick) 0-60:')
for i in lo_peaks:
    if t[i] < 60.2:
        print('%.3f(%.1f)' % (t[i], lo_on[i]), end='  ')
print('\nHIGH peaks (snare/hat) 0-60:')
for i in hi_peaks:
    if t[i] < 60.2:
        print('%.3f(%.1f)' % (t[i], hi_on[i]), end='  ')
print()
# chart 4 rows segments
W,H=2400,1500
img=Image.new('RGB',(W,H),(8,10,12)); d=ImageDraw.Draw(img)
segs=[(0,15.2),(14.4,30.2),(29.4,45.2),(44.2,60.0)]
for row,(a,b) in enumerate(segs):
    top=30+row*370; h=300
    def X(tt): return int(80 + (tt-a)/(b-a)*(W-140))
    # spectrogram bands as lines
    for name,arr,col in [('low',lowd,(255,170,60)),('vocal',vd,(80,170,255)),('high',highd,(200,100,255))]:
        pts=[]
        for i in range(0,len(t),2):
            if t[i]<a or t[i]>b: continue
            pts.append((X(t[i]), top+int((1-(arr[i]+45)/45)*h)))
        d.line(pts, fill=col, width=1)
    # grid every 0.5 sec
    for ss in np.arange(np.ceil(a*2)/2, b, 0.5):
        x=X(ss); d.line([(x,top),(x,top+h)], fill=(40,45,50) if ss%1 else (70,78,84))
        d.text((x+2,top-14), '%.1f'%ss, fill=(170,180,184))
    # beat positions from librosa / grid guess 0.458
    for k in range(0,200):
        tt=0.22+k*0.4587
        if a<=tt<=b:
            d.line([(X(tt),top+h-20),(X(tt),top+h)], fill=(255,255,255), width=2)
    d.text((10, top+10), 'SEG %d  %.1f-%.1f'%(row,a,b), fill=(240,240,240))
img.save(R/'peaks_overview.png')
# print smoothed RMS every 0.25 and maybe key change/energy shifts
print('\nSections energy (mean rms_db per 1s):')
rms=dbn(librosa.feature.rms(y=y,frame_length=2048,hop_length=hop)[0])
for s in range(60):
    m=(t>=s)&(t<s+1)
    print('%02d:%5.1f'%(s,rms[m].mean()), end='  ')
    if s%10==9: print()
print()
