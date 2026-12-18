import json
from pathlib import Path
for f in ['forced_align_mms.json','whisper_vocals60.json']:
    p=Path('work/analysis')/f
    d=json.loads(p.read_text(encoding='utf-8'))
    print('\n====',f, type(d))
    if isinstance(d, dict):
        print('keys:', list(d.keys())[:20])
        for k,v in d.items():
            if isinstance(v, list): print(k, 'len', len(v), 'first', v[:2])
            elif isinstance(v,(str,int,float)): print(k, '=', v)
            elif isinstance(v, dict): print(k, 'dict keys', list(v.keys())[:10])
    else:
        print('len', len(d), d[:2])
