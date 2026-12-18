import json
d=json.load(open('work/analysis/timeline.json',encoding='utf-8'))
print('keys:', list(d.keys()))
for k,v in d.items():
    if isinstance(v,list): print(k, len(v), 'first:', (list(v[0].keys()) if v and isinstance(v[0],dict) else v[:3]))
    elif isinstance(v,dict): print(k, 'dict keys', list(v.keys())[:15])
    else: print(k, '=', v)
print('\nLYRICS:')
for ln in d.get('lyrics',[]):
    print(f"\n{ln.get('id')} [{ln.get('start')}-{ln.get('end')}] '{ln.get('text')}' conf={ln.get('confidence')}")
    if ln.get('words'): print('  '+' '.join(f"{w.get('text') or w.get('word')}@{w.get('start'):.3f}" + ('*' if w.get('emphasis') else '') for w in ln['words']))
    if ln.get('keywords'): print('  KW: '+' | '.join(f"{w.get('text')}@{w.get('start')}" for w in ln['keywords']))
