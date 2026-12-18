import json, shutil, os, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent

def dump_whisper(name):
    d = json.loads((ROOT / name).read_text(encoding='utf-8'))
    print(f'=== {name} model={d.get("model")} duration={d.get("duration")}')
    for s in d['segments']:
        print(f"[{s['start']:.2f} -> {s['end']:.2f}] {s['text']!r}")
        print('   ' + ' '.join(f"{w['word'].strip()}@{w['start']:.2f}-{w['end']:.2f}(p{w['prob']:.2f})" for w in s['words']))

dump_whisper('whisper_65s.json')

f = json.loads((ROOT / 'audio_features.json').read_text(encoding='utf-8'))
print('=== audio_features keys', {k: (len(v) if isinstance(v, list) else v) for k, v in f.items()})
print('beats:', f['beats'])

print('=== tools')
for exe in ['uv', 'ffmpeg', 'ffprobe', 'sox', 'git', 'nvidia-smi']:
    print(exe, shutil.which(exe))
print('=== env')
for k in ['HF_ENDPOINT', 'HF_HOME', 'PIP_INDEX_URL', 'HTTP_PROXY', 'HTTPS_PROXY']:
    print(k, os.environ.get(k))
print('=== wav info')
import soundfile as sf
for name in ['first60.wav', 'first65.wav']:
    info = sf.info(str(ROOT / name))
    print(name, info)
print('=== disk')
print(shutil.disk_usage(str(ROOT)))
