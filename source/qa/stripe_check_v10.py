"""Dark-region row parity check for the v10 FULL clip (software Canvas2D path)."""
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
QA = ROOT / "work" / "qa_v10"
TMP = QA / "_stripe_v10"; TMP.mkdir(exist_ok=True)
VID = ROOT / "world.execute(me)_v10_full_213s_1080p30.mp4"

def grab(t):
    out = TMP / f"s_{t:.2f}.png"
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{t:.3f}", "-i", str(VID), "-frames:v", "1", str(out)], check=True)
    return np.asarray(Image.open(out).convert("RGB"), dtype=np.float32)

def parity(im, box):
    x0, y0, x1, y1 = box
    g = im[y0:y1, x0:x1].mean(axis=2)
    rows = g.mean(axis=1)
    mean = rows.mean()
    par = (rows[0::2].mean() - rows[1::2].mean()) / mean * 100 if mean > 1 else 0
    rd = float(np.abs(np.diff(rows, axis=0)).mean())
    return mean, par, rd

boxes = {"left": (90, 420, 420, 730), "bottom": (760, 940, 1500, 1030)}
times = [5.0, 20.0, 35.0, 50.0, 65.0, 80.0, 91.0, 101.0, 113.0, 126.5, 139.8, 147.0, 161.0, 170.0, 178.0, 193.0, 202.0, 208.0, 212.0, 213.2]
lines = ["v10 FULL — row parity in dark regions (encoded MP4 1920x1080); parity = (evenRows-oddRows)/mean, +-0.5% noise floor",
         f"{'t(abs)':>8} {'region':>7} | {'mean':>8} {'parity%':>9} {'rowdiff':>8}"]
for t in times:
    im = grab(t)
    for rn, box in boxes.items():
        m, q, d = parity(im, box)
        lines.append(f"{t:8.2f} {rn:>7} | {m:8.2f} {q:9.2f} {d:8.2f}")
(QA / "stripe_check_v8.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
print("\n".join(lines))
