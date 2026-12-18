import json, collections
d=json.load(open('work/analysis/timeline.json',encoding='utf-8'))
print(collections.Counter(a['kind'] for a in d['accents']))
print('max accents:', sorted([(a['t'],a['strength'],a['kind'],a.get('tag')) for a in d['accents']], key=lambda x:-x[1])[:25])
# energy stats/peaks
ec=d['energy_curve']; print('energy keys', list(ec.keys()), 'len', len(ec['times']), ec['times'][:3], ec['times'][-2:])
print('rms range', min(ec['rms']), max(ec['rms']), 'combined', min(ec['combined']), max(ec['combined']))
