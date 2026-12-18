import json
from pathlib import Path
d=json.loads(Path('work/analysis/timeline.json').read_text(encoding='utf8'))
print('LINES')
for q in d['lyrics']:
    print(f"{q['id']} {q['start']:.3f}-{q['end']:.3f} c={q['confidence']:.2f} lead={q['consonant_lead']} | {q['text']}")
print('\nSELECTED KEYWORDS')
keys={'PROTECTION','OBJECT CREATION','OBJECT','CREATION','INITIALIZATION','SIMULATION','DIMENSION','CIRCUMFERENCE','TANGENTS','LIMITATIONS','Switch my current','AC','DC','blind','vision','So dizzy (1)','So dizzy (2)','dizzy (1)','dizzy (2)','Oh we can travel','A.D.','B.C.','unite','deeply (1)','deeply (2)','If I can','Switch','Set','Fill','sine','infinity','Then','If','Of','we','can','travel'}
for k in d['keywords']:
    if k['text'] in keys:
        extra=''
        if 'sub_onsets' in k: extra=' sub='+str([(s['text'],s['start']) for s in k['sub_onsets']])
        print(f"{k['line_id']} {k['text']} {k['start']:.3f}-{k['end']:.3f} c={k['confidence']:.2f} lead={k.get('consonant_lead')}{extra}")
print('\nPOST60')
for p in d['post_60_preview']:
    print(p['id'], p['start'], p['end'], p['text'], p.get('confidence'))
print('\nBEATS',len(d['beats']),d['beats'][:8],d['beats'][-8:])
print('DOWNBEATS',len(d['downbeats']),d['downbeats'])
print('ENERGY LEN',len(d['energy_curve']['times']),d['energy_curve']['times'][:2],d['energy_curve']['times'][-2:])
for k in ['rms','low','mid','high','combined']:
    a=d['energy_curve'][k]; print(k,'min/max/mean',min(a),max(a),round(sum(a)/len(a),3))
print('SECTION ENERGY',[(s['start'],s['end'],s['energy'],s['low_mean'],s['mid_mean'],s['high_mean']) for s in d['sections']])
print('ACCENTS',len(d['accents']))
