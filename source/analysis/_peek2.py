import json
d=json.load(open('work/analysis/forced_align_mms.json',encoding='utf-8'))
for ln in d['lines']:
    print(f"{ln['id']} [{ln['window'][0]:.2f}-{ln['window'][1]:.2f}] {ln['text']} conf={ln['mean_conf']:.2f}")
    print('   ' + ' '.join(f"{w['text']}@{w['start']:.2f}" for w in ln['words']))
