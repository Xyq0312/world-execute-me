import json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
d=json.loads((ROOT/'forced_align_vocals.json').read_text(encoding='utf8'))
for ln in d['lines']:
    if ln['id'] in ['L01','L02','L03','L04','L06','L09','L20','L24','L25']:
        print('\n'+ln['id'], ln['text'])
        print(' '.join(f"{c['ch']}@{c['start']:.2f}-{c['end']:.2f}" for c in ln['chars']))
