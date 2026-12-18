import json
d=json.load(open('work/analysis/whisper_vocals60.json',encoding='utf-8'))
for s in d['segments']:
    print(f"[{s['start']:.2f}-{s['end']:.2f}] {s['text']}")
    print('  '+' '.join(f"{w['word'].strip()}@{w['start']:.2f}" for w in s['words']))
