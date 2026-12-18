import json, math
from pathlib import Path
ROOT = Path(__file__).resolve().parent
d = json.loads((ROOT/'timeline.json').read_text(encoding='utf8'))
errors=[]; warns=[]
# required
for k in ['fps','bpm','beat_period','beat_offset','beats','downbeats','accents','sections','lyrics','vocal_onsets','energy_curve','cuts_suggested','notes']:
    if k not in d: errors.append('missing '+k)
assert d['fps']==30
# beats
beats=d['beats']; assert beats==sorted(beats); assert all(0<=b<60 for b in beats); assert abs(beats[-1]-59.860)<0.002
assert d['downbeats']==beats[::4]
assert len(beats)==130 and len(d['downbeats'])==33
# energy
e=d['energy_curve']; L=len(e['times']); assert L==1801, L
for k in ['rms','low','mid','high','combined']:
    a=e[k]; assert len(a)==L; assert all(0<=x<=1 for x in a),k
assert abs(e['times'][1]-1/30)<0.001
# lyrics
lyr=d['lyrics']; assert len(lyr)==25
assert len(d['vocal_onsets'])==25 and d['vocal_onsets']==[q['start'] for q in lyr]
assert len(d['vocal_onsets_detail'])==25
prev_end=-1
for q in lyr:
    if not (0<=q['start']<60): errors.append('line start out '+q['id'])
    if q['start']<prev_end-1e-6: errors.append('overlap '+q['id']+' '+str(q['start'])+'<'+str(prev_end))
    prev_end=q['end']
    ws=q['words']; assert ws[0]['start']==q['start'], q['id']
    for i,w in enumerate(ws):
        if i and w['start']<ws[i-1]['start']: errors.append('word order '+q['id'])
        if abs(w['end']- (ws[i+1]['start'] if i+1<len(ws) else q['end']))>0.0011: errors.append('word end '+q['id']+' '+w['text'])
    for kw in q['keywords']:
        if not (q['start']-1e-6<=kw['start']<=kw['end']+1e-6<=q['end']+1e-6): errors.append('kw range '+str(kw))
        if abs(kw['start']-min(w['start'] for w in ws if w['start']<=kw['start']+1e-6 and w['end']>=kw['start']-1e-6))>0.02:
            # keyword phrase may start at a word start; just warn if not matching any word start
            if not any(abs(kw['start']-w['start'])<0.011 for w in ws): warns.append('kw start not on word '+str(kw))
# accents
a=d['accents']; assert a==sorted(a,key=lambda z:z['t'])
ok_kinds={'kick','snare','hat','synth','section','vocal'}
for ev in a:
    if ev['kind'] not in ok_kinds: errors.append('bad kind '+ev['kind'])
    if not (0<=ev['t']<=60): errors.append('accent out '+str(ev))
    if not (0<=ev['strength']<=1): errors.append('strength out '+str(ev))
# times 3 decimals
def check3(x,label):
    if abs(round(x,3)-x)>1e-9: errors.append('not 3dp '+label+' '+str(x))
for b in beats: check3(b,'beat')
for q in lyr:
    check3(q['start'],'line start'); check3(q['end'],'line end')
    for w in q['words']: check3(w['start'],'word'); check3(w['end'],'wordend')
    for k in q['keywords']: check3(k['start'],'kw'); check3(k['end'],'kwend')
for ev in a: check3(ev['t'],'accent')
# print report
print('OK errors',errors[:10],'count',len(errors),'warnings',warns[:5],'count',len(warns))
print('lyrics',len(lyr),'words',sum(len(q['words']) for q in lyr),'keywords',sum(len(q['keywords']) for q in lyr))
print('accents',len(a),'kinds',{k:sum(1 for ev in a if ev['kind']==k) for k in sorted(ok_kinds)})
print('energy n',L,'combined range',min(e['combined']),max(e['combined']))
print('line start range',lyr[0]['start'],lyr[-1]['start'],'L25 end',lyr[-1]['end'])
print('energy at key times:',[(t, e['combined'][int(round(t*30))]) for t in [0.0,0.175,0.32,7.705,15.09,22.475,29.861,37.245,44.63,52.015,58.94,59.4,60.0]])
print('section energy',[(s['start'],s['end'],s['energy']) for s in d['sections']])
print('accents first/last',a[0],a[-1])
