import numpy as np, soundfile as sf, json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
stemdir=ROOT/'stems/htdemucs_ft'
stems={}
for n in ['vocals','drums','bass','other']:
    y,sr=sf.read(str(stemdir/(n+'.wav')),dtype='float32'); stems[n]=y.mean(axis=1) if y.ndim>1 else y
print('sr',sr,'len',len(stems['vocals'])/sr)
for start,end in [(0,15),(15,29.5),(29.5,44),(44,59.4),(59.4,65)]:
    a=int(start*sr); b=int(min(end,65)*sr)
    print(f'--- {start}-{end}s')
    for n in ['vocals','drums','bass','other']:
        x=stems[n][a:b]; print(f' {n:6s} rms={np.sqrt(np.mean(x**2)):.4f} peak={np.abs(x).max():.3f} rmsdB={20*np.log10(np.sqrt(np.mean(x**2))+1e-9):.1f}')
print('vocal RMS per 0.25s (dB rel):')
x=stems['vocals']; w=int(.25*sr); rms=np.array([np.sqrt(np.mean(x[i:i+w]**2)) for i in range(0,len(x)-w,w)])
db=20*np.log10(rms+1e-7); db-=db.max()
for i in range(0,len(db),4):
    print(f'{i*.25:5.2f}s', ' '.join(f'{v:5.1f}' for v in db[i:i+4]))
# save 16k mono vocal stem and separate 48k? resample via scipy
from scipy.signal import resample_poly
v16=resample_poly(x,16000,sr).astype(np.float32)
sf.write(str(ROOT/'vocals16k.wav'),v16,16000,subtype='FLOAT')
# Also write 48k wav of vocal stem for alignment convenience
sf.write(str(ROOT/'vocals48k.wav'),x,48000,subtype='FLOAT')
print('saved vocals16k/vocals48k')
