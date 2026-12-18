import json
d=json.load(open('work/analysis/timeline.json',encoding='utf-8'))
for ln in d['lyrics'][23:]:
    print(f"\n{ln['id']} [{ln['start']}-{ln['end']}] '{ln['text']}' conf={ln['confidence']}")
    print('  '+' '.join(f"{w['text']}@{w['start']:.3f}" for w in ln['words']))
print('\npost60:', [(x['id'],x['start'],x['end'],x['text']) for x in d['post_60_preview']])
print('\nsections:', [(s['start'],s['end'],s['name_en']) for s in d['sections']])
print('\naccents sample:', d['accents'][:8])
print('\nenergy combined 30fps samples:', [(t, round(v,2)) for t,v in zip(d['energy_curve']['times'][::30], d['energy_curve']['combined'][::30])])
print('\ncuts_suggested:', d['cuts_suggested'])
