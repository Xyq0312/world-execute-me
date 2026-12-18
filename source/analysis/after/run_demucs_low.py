"""Run single-model htdemucs on 60-212 s with 2 threads and BelowNormal priority."""
import ctypes, os, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VENV_PY = ROOT.parent / '.venv-audio' / 'Scripts' / 'python.exe'
os.environ['OMP_NUM_THREADS'] = '2'
os.environ['MKL_NUM_THREADS'] = '2'
os.environ['OPENBLAS_NUM_THREADS'] = '2'
os.environ['TORCH_HOME'] = str(ROOT / 'models' / 'torch')
try:
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)  # BELOW_NORMAL
except Exception as e:
    print('priority', e, flush=True)
cmd = [str(VENV_PY), '-m', 'demucs', '--name', 'htdemucs', '--out', str(ROOT / 'stems'),
       '--filename', '{stem}.wav', '--device', 'cpu', '--jobs', '1', str(ROOT.parent.parent / 'render' / 'audio' / 'master_after60.wav')]
print('run', ' '.join(cmd), flush=True)
t0 = time.time()
r = subprocess.run(cmd, cwd=str(ROOT))
print('exit', r.returncode, 'elapsed', round(time.time() - t0, 1), flush=True)
