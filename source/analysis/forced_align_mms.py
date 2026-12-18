"""Phoneme/character-level CTC forced alignment with torchaudio MMS_FA (independent cross-check)."""
import argparse, json, time
from pathlib import Path
import numpy as np, soundfile as sf, torch, torchaudio
ROOT=Path(__file__).resolve().parent
# (id, words to align, window start, window end)
LINES=[
 ('L01','SWITCH ON THE POWER LINE',0.00,1.82),('L02','REMEMBER TO PUT ON PROTECTION',1.70,3.75),
 ('L03','LAY DOWN YOUR PIECES',3.60,5.32),('L04','AND LETS BEGIN OBJECT CREATION',5.20,7.42),
 ('L05','FILL IN MY DATA PARAMETERS',7.36,10.02),('L06','INITIALIZATION',10.02,11.18),
 ('L07','SET UP OUR NEW WORLD',11.10,12.90),('L08','AND LETS BEGIN THE SIMULATION',12.76,14.62),
 ('L09','IF IM A SET OF POINTS',29.35,31.38),('L10','THEN I WILL GIVE YOU MY DIMENSION',31.25,33.30),
 ('L11','IF IM A CIRCLE',33.20,34.92),('L12','THEN I WILL GIVE YOU MY CIRCUMFERENCE',34.78,37.28),
 ('L13','IF IM A SINE WAVE',37.10,38.72),('L14','THEN YOU CAN SIT ON ALL MY TANGENTS',38.58,40.88),
 ('L15','IF I APPROACH INFINITY',40.70,42.34),('L16','THEN YOU CAN BE MY LIMITATIONS',42.14,44.28),
 ('L17','SWITCH MY CURRENT',43.82,45.88),('L18','TO A C TO D C',45.74,47.76),
 ('L19','AND THEN BLIND MY VISION',47.58,49.62),('L20','SO DIZZY SO DIZZY',49.42,51.44),
 ('L21','OH WE CAN TRAVEL',51.28,53.22),('L22','TO A D TO B C',53.04,55.10),
 ('L23','AND WE CAN UNITE',54.90,57.04),('L24','SO DEEPLY SO DEEPLY',56.86,58.82),
 ('L25','IF I CAN LIVE',58.72,60.75),('L26','I CAN GIVE YOU ALL THE STIMULATIONS',60.30,62.95),
 ('L27','THEN WE CAN END IT ALL',62.82,64.82),
]
ap=argparse.ArgumentParser(); ap.add_argument('--audio',default=str(ROOT/'vocals48k.wav')); ap.add_argument('--out',default=str(ROOT/'forced_align_mms.json')); args=ap.parse_args()
torch.set_num_threads(8)
bundle=torchaudio.pipelines.MMS_FA
dict_=bundle.get_dict(); tok=bundle.get_tokenizer(); aligner=bundle.get_aligner()
t0=time.time(); model=bundle.get_model().eval(); print('loaded',round(time.time()-t0,1),flush=True)
wav,sr=sf.read(args.audio,dtype='float32'); wav=wav.mean(axis=1) if wav.ndim>1 else wav
res=[]
for lid,text,ws,we in LINES:
 a=int(max(0,ws)*sr); b=int(min(len(wav)/sr,we)*sr); seg=wav[a:b]
 w16=torchaudio.functional.resample(torch.from_numpy(seg).float().unsqueeze(0),sr,16000)
 w16=(w16-w16.mean())/(w16.std()+1e-7)
 with torch.inference_mode(): em,_=model(w16); logp=torch.log_softmax(em[0].float(),dim=-1)
 words=text.split(); tokens=tok([w.lower() for w in words])
 # any unknown chars? tokenizer would keyerror
 spans=aligner(logp,tokens)
 ratio=(we-ws)/em.shape[1]
 out=[]
 for w,sp in zip(words,spans):
  st=ws+sp[0].start*ratio; en=ws+sp[-1].end*ratio
  out.append({'text':w,'start':round(float(st),3),'end':round(float(en),3),'conf':round(float(np.mean([s.score for s in sp])),3)})
 mc=float(np.mean([w['conf'] for w in out])) if out else 0
 res.append({'id':lid,'text':text,'window':[ws,we],'words':out,'mean_conf':round(mc,3)})
 print(f"{lid} mc={mc:.2f}: "+' | '.join(f"{w['text']}@{w['start']:.2f}-{w['end']:.2f}" for w in out),flush=True)
(ROOT/'forced_align_mms.json').write_text(json.dumps({'method':'torchaudio MMS_FA forced alignment','audio':args.audio,'lines':res},ensure_ascii=False,indent=1),encoding='utf8')
print('saved; elapsed',round(time.time()-t0,1))
