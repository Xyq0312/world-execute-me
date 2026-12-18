"""Compare 0–89.97 s of v7 full (old) vs v10 full (re-rendered from same frozen v6/v7 sources) to prove the front is unchanged except the new duration/frame-count chrome."""
import subprocess, numpy as np
from PIL import Image
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; QA=ROOT/'work/qa_v10'; tmp=QA/'cmp0'; tmp.mkdir(exist_ok=True)
v7=ROOT/'world.execute(me)_v7_full_211s_1080p30.mp4'; v10=ROOT/'world.execute(me)_v10_full_213s_1080p30.mp4'
def grab(v,t,out):
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',f'{t:.3f}','-i',str(v),'-frames:v','1',str(out)],check=True)
    return np.asarray(Image.open(out).convert('RGB'),dtype=np.float32)
for t in [0.5,5.0,15.0,30.0,45.0,60.0,75.0,85.0,89.7,89.95]:
    a=grab(v7,t,tmp/f'v7_{t:.2f}.png'); b=grab(v10,t,tmp/f'v10_{t:.2f}.png')
    d=np.abs(a-b); m=float(d.mean()); p99=float(np.percentile(d,99)); mx=float(d.max()); pct=float((d.max(axis=2)>24).mean()*100)
    ys,xs=np.where(d.max(axis=2)>24)
    bbox=(int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())) if len(xs) else None
    print(f't={t:6.2f} mean|d|={m:.3f} p99={p99:.1f} max={mx:.0f} px>24={pct:.3f}% bbox={bbox}')
