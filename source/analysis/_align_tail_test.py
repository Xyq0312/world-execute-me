import sys, json, time
from pathlib import Path
import numpy as np, soundfile as sf, torch, torchaudio, torchaudio.functional as F
ROOT=Path(__file__).resolve().parent
wav,sr=sf.read(str(ROOT/'vocals48k.wav'),dtype='float32'); wav=wav.mean(axis=1) if wav.ndim>1 else wav
TESTS=[
 ('A_IfICan', 'IF I CAN', 58.80, 60.25),
 ('B_IfICan', 'IF I CAN', 59.30, 60.20),
 ('A_IfICan2', 'IF I CAN IF I CAN', 58.80, 60.65),
 ('B_IfICan2', 'IF I CAN IF I CAN', 59.30, 60.65),
 ('Full', 'IF I CAN IF I CAN GIVE YOU ALL THE', 58.80, 62.10),
 ('Stim', 'STIMULATIONS', 61.70, 63.05),
 ('Full2', 'IF I CAN IF I CAN GIVE YOU ALL THE STIMULATIONS', 58.80, 63.10),
 ('ThenIcan', 'THEN I CAN THEN I CAN BE YOUR ONLY', 62.95, 65.50),
]
def run(model_name, bundle):
    labels=bundle.get_labels(); l2i={c:i for i,c in enumerate(labels)}; model=bundle.get_model().eval(); torch.set_num_threads(8)
    print('\n#####',model_name,flush=True)
    for name,text,ws,we in TESTS:
        a=int(ws*sr); b=int(we*sr); seg=wav[a:b]
        w16=torchaudio.functional.resample(torch.from_numpy(seg).float().unsqueeze(0),sr,16000); w16=(w16-w16.mean())/(w16.std()+1e-7)
        with torch.inference_mode(): em,_=model(w16); logp=torch.log_softmax(em[0].float(),-1)
        # build tokens (single phrase incl spaces mapped to |)
        at=text.replace(' ','|'); toks=[l2i[c] for c in at]
        al,sc=F.forced_align(logp.unsqueeze(0),torch.tensor([toks],dtype=torch.int32),blank=0); spans=F.merge_tokens(al[0],sc[0].exp()); ratio=(we-ws)/em.shape[1]
        # print char groups by word
        wi=0; cur=[]; out=[]
        for ch,sp in zip(at,spans):
            if ch=='|':
                if cur: out.append((wi,ws+cur[0][0]*ratio,ws+cur[-1][1]*ratio,cur)); wi+=1; cur=[]
            else: cur.append((sp.start,sp.end,ch,float(sp.score)))
        if cur: out.append((wi,ws+cur[0][0]*ratio,ws+cur[-1][1]*ratio,cur))
        words=text.split()
        print(f'{name:12s} [{ws:.2f}-{we:.2f}] ' + ' | '.join(f"{words[wi]}@{st:.2f}-{en:.2f}" for wi,st,en,cur in out))
        # print char detail for first 30 chars
        # print('   '+' '.join(f'{c[2]}@{ws+c[0]*ratio:.2f}-{ws+c[1]*ratio:.2f}' for _,_,_,cur in out for c in cur))
for name in sys.argv[1:]:
    run(name,getattr(torchaudio.pipelines,name))
