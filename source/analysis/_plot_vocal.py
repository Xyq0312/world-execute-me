import json, sys
import numpy as np, soundfile as sf
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from scipy.signal import stft
ROOT=Path(__file__).resolve().parent
y,sr=sf.read(str(ROOT/'vocals48k.wav'),dtype='float32')
W=json.loads((ROOT/'whisper_65s.json').read_text(encoding='utf8'))
BASE=json.loads((ROOT/'forced_align_vocals.json').read_text(encoding='utf8'))
LARGE=json.loads((ROOT/'forced_align_large.json').read_text(encoding='utf8'))
# beat grid
off=0.320; per=0.4615521
beats=off+np.arange(0,131)*per; beats=beats[beats<65]
downbeats=beats[np.arange(len(beats))%4==0]
# word markers flattened
def flat_words(js):
    out=[]
    for ln in js['lines']:
        for w in ln['words']:
            out.append((w['start'],w['text']))
    return out
bw=flat_words(BASE); lw=flat_words(LARGE)
ww=[(w['start'],w['word'].strip()) for s in W['segments'] for w in s['words']]

def plot(t0,t1,name,figw=22,figh=9):
    m=(np.arange(len(y))/sr>=t0)&(np.arange(len(y))/sr<=t1)
    seg=y[m]
    # RMS envelope 10ms
    hopw=int(.005*sr); win=int(.020*sr)
    e=np.sqrt(np.convolve(seg**2,np.ones(win)/win,mode='same'))[::hopw]
    et=t0+np.arange(len(e))*hopw/sr
    edb=20*np.log10(e+1e-6); edb-=edb.max()
    # spectrogram 2.5ms hop
    f,ts,Z=stft(seg,fs=sr,nperseg=1024,noverlap=1024-120,nfft=2048,boundary=None)
    mag=20*np.log10(np.abs(Z)+1e-7); mag-=mag.max()
    fm=(f>=55)&(f<=10000)
    fig,axs=plt.subplots(3,1,figsize=(figw,figh),sharex=True,gridspec_kw={'height_ratios':[1.15,2.5,1.3]})
    ax=axs[0]
    ax.plot(et,edb,color='#0b6',lw=1.1)
    ax.set_ylim(-55,2); ax.set_ylabel('vocal stem\nRMS dB rel'); ax.grid(True,axis='y',alpha=.25)
    ax.set_title(f'Vocal stem diagnostics {t0:.2f}-{t1:.2f}s   | magenta=whisper, cyan=wav2vec2-base, orange=wav2vec2-large, white=downbeat, gray=beat, dotted=16th',fontsize=10,loc='left')
    # spectrogram log-freq axes
    ax=axs[1]
    im=ax.pcolormesh(ts+t0,f[fm],mag[fm],shading='auto',cmap='magma',vmin=-70,vmax=0)
    ax.set_yscale('log'); ax.set_ylim(60,9000); ax.set_ylabel('freq Hz (log)')
    fig.colorbar(im,ax=ax,pad=0.005,label='dB rel')
    # high band energy
    ax=axs[2]
    hb=(f>=3500)&(f<=12000); hbE=10*np.log10(np.mean(np.abs(Z[hb])**2,axis=0)+1e-12); hbE-=hbE.max()
    mb=(f>=250)&(f<3500); mbE=10*np.log10(np.mean(np.abs(Z[mb])**2,axis=0)+1e-12); mbE-=mbE.max()
    ax.plot(ts+t0,mbE,color='#39f',lw=1,label='250-3500 Hz')
    ax.plot(ts+t0,hbE,color='#f80',lw=1,label='3500-12000 Hz')
    ax.set_ylim(-55,3); ax.grid(True,axis='y',alpha=.25); ax.legend(loc='lower right',fontsize=8,ncol=2); ax.set_ylabel('band energy dB')
    ax.set_xlabel('time (s)')
    # vlines on all axes
    for a in axs:
        for b in beats:
            a.axvline(b,color='#bbb',lw=.4,alpha=.55,zorder=0)
        for b in downbeats:
            a.axvline(b,color='white',lw=.9,alpha=.75,zorder=0)
        for b in np.arange(off,65,per/4):
            if t0<=b<=t1: a.axvline(b,color='#777',lw=.3,ls=':',alpha=.5,zorder=0)
        for tt,txt in ww:
            if t0<=tt<=t1:
                a.axvline(tt,color='magenta',lw=1.1,ls='--',alpha=.7)
        for tt,txt in bw:
            if t0<=tt<=t1:
                a.axvline(tt,color='cyan',lw=.9,ls='-',alpha=.75)
        for tt,txt in lw:
            if t0<=tt<=t1:
                a.axvline(tt,color='orange',lw=.9,ls='-',alpha=.8)
    # labels for markers on top axis
    for tt,txt in ww:
        if t0<=tt<=t1: axs[0].text(tt,1.5,txt,rotation=65,fontsize=6,color='magenta',ha='left',va='bottom')
    for tt,txt in lw:
        if t0<=tt<=t1: axs[0].text(tt,-51,txt,rotation=65,fontsize=6,color='#ffb000',ha='left',va='bottom')
    axs[0].set_xlim(t0,t1)
    tickstep=.1 if (t1-t0)<=6 else .2
    axs[2].set_xticks(np.arange(np.ceil(t0/tickstep)*tickstep,t1+1e-6,tickstep))
    axs[2].tick_params(axis='x',labelsize=8)
    plt.setp([a.get_xticklabels() for a in axs],rotation=0)
    fig.tight_layout(h_pad=.25)
    fig.savefig(ROOT/name,dpi=130)
    plt.close(fig)

if len(sys.argv)>=4:
    plot(float(sys.argv[1]),float(sys.argv[2]),sys.argv[3],figw=24,figh=10)
    print('saved',sys.argv[3],flush=True)
else:
    segs=[(0.0,4.5,'diag_00_045.png'),(3.4,7.7,'diag_034_077.png')]
    for a,b,n in segs:
        plot(a,b,n)
        print('saved',n,flush=True)
