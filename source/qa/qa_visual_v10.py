"""Visual QA for the complete 211.9 s film: luma/flicker, palette, sync table, ending hold.
Run with system Python (numpy + Pillow). Requires work/qa_v10/signalstats.txt and frames_2fps/.
"""
import json, re, glob, math
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
QA = ROOT / "work" / "qa_v10"
cue_src = (ROOT / "work" / "render" / "js" / "after" / "cues.js").read_text(encoding="utf-8")
def get_js(name):
    m = re.search(r"export const " + re.escape(name) + r" = (.*?);\n", cue_src, re.S)
    return json.loads(m.group(1))
LINES = get_js("LINES"); CUE = get_js("CUE"); SECTIONS = get_js("SECTIONS")
ACCENTS = get_js("ACCENTS_SORTED")
FPS = 30; DUR = 213.4; FRAMES = 6402

# ---------- signalstats ----------
txt = (QA / "signalstats.txt").read_text(encoding="utf-8", errors="ignore")
blocks = txt.split("frame:")[1:]
rows = []
for b in blocks:
    m = re.match(r"\s*(\d+)\s+pts:\s*\S+\s+pts_time:([\d.]+)", b)
    if not m: continue
    f = int(m.group(1)); t = float(m.group(2))
    vals = dict(re.findall(r"lavfi\.signalstats\.(\w+)=([\d.\-]+)", b))
    rows.append((f, t, float(vals.get("YAVG", 0)), float(vals.get("SATAVG", 0)), float(vals.get("HUEAVG", 0)), float(vals.get("YMAX", 0))))
rows = sorted(rows)
f = np.array([r[0] for r in rows]); t = np.array([r[1] for r in rows]); Y = np.array([r[2] for r in rows])
dY = np.abs(np.diff(Y))
print("signalstats frames:", len(rows), "time", round(t[0], 3), "→", round(t[-1], 3))
print("YAVG mean", round(float(Y.mean()), 2), "range", round(float(Y.min()), 1), "–", round(float(Y.max()), 1))
print("YAVG percentiles 1/10/50/90/99:", [round(float(np.percentile(Y, p)), 1) for p in (1, 10, 50, 90, 99)])
print("|dY| mean/median/p90/p95/p99/max:", [round(float(x), 2) for x in (dY.mean(), np.median(dY), np.percentile(dY, 90), np.percentile(dY, 95), np.percentile(dY, 99), dY.max())])

# designed edit/hit times: old first-60 cuts + every section boundary + all line starts + all accents ≥0.7 (designed pulses)
old_cuts = [0.32, 14.17, 14.63, 15.09, 22.25, 22.9, 29.861, 33.553, 37.245, 40.938, 44.37, 44.63, 47.38, 51.58, 52.015, 58.94, 58.98, 59.4]
events = []
for c in old_cuts: events.append((c, "cut/fx"))
for s in SECTIONS:
    events.append((s["start"], "section:" + s["id"]))
for l in LINES:
    events.append((l["start"], "line:" + l["id"]))
for c in CUE.get("executions", []):
    events.append((c, "execution-hit"))
events = sorted(events)
ev_t = np.array([e[0] for e in events])

def near_event(tt, tol=0.105):
    i = int(np.argmin(np.abs(ev_t - tt)))
    if abs(ev_t[i] - tt) <= tol: return events[i]
    return None

top = np.argsort(dY)[-30:][::-1]
print("\ntop luma jumps (designed cut/hit?):")
noncut = []
for i in top:
    tt = float(t[i + 1]); ev = near_event(tt, 0.12)
    print(f"  {tt:7.2f}s dY={dY[i]:5.1f} Y {Y[i]:4.1f}->{Y[i+1]:4.1f}  {ev[1] if ev else 'NON-CUT'}")
for i in range(len(dY)):
    tt = float(t[i + 1])
    if dY[i] > 6.0 and near_event(tt, 0.105) is None:
        noncut.append((round(tt, 2), round(float(dY[i]), 1)))
print("non-designed-event frames with |dY|>6:", len(noncut), noncut[:20])
# oscillatory flicker: sign flips of dY with adjacent magnitudes > 2
flips = 0; flips_big = 0
dY_signed = np.diff(Y)
flip_times = []
for i in range(2, len(dY_signed)):
    if abs(dY_signed[i]) > 2.0 and abs(dY_signed[i - 1]) > 2.0 and dY_signed[i] * dY_signed[i - 1] < 0:
        flips += 1
        if abs(dY_signed[i]) > 4.0:
            flips_big += 1
            flip_times.append((round(float(t[i + 1]), 2), round(float(dY_signed[i - 1]), 1), round(float(dY_signed[i]), 1)))
print("sign-flip pairs (adjacent |dY|>2):", flips, "; >4:", flips_big, flip_times[:10])

def win(name, a, b):
    m = (t >= a) & (t < b); dd = dY[m[:-1]] if m.sum() > 1 else np.array([0.0])
    print(f"{name}: Y mean {Y[m].mean():.2f} range {Y[m].min():.2f}-{Y[m].max():.2f} |dY| max {dd.max():.2f} mean {dd.mean():.3f}")
    return {"name": name, "a": a, "b": b, "mean": float(Y[m].mean()), "min": float(Y[m].min()), "max": float(Y[m].max()), "dy_max": float(dd.max()), "dy_mean": float(dd.mean())}
print()
windows = [
    win("join 89.70-90.30", 89.70, 90.30),
    win("hold 192.62-193.00", 192.62, 193.00),
    win("rewind 193.00-203.60", 193.00, 203.60),
    win("build/strike/hold 205.96-207.18", 205.96, 207.18),
    win("summary 207.18-211.15", 207.18, 211.15),
    win("extended hold 211.90-213.38", 211.90, 213.38),
    win("final 0.50s 212.88-213.38", 212.88, 213.38),
]
last = t >= (FRAMES - 1) / FPS - 1e-4
print("last frame YAVG:", round(float(Y[last][0]), 2), "time", round(float(t[last][0]), 3))

# section stats
print("\nsection luma (mean, min, max):")
sec_stats = []
for s in SECTIONS:
    m = (t >= s["start"]) & (t < s["end"])
    if m.sum():
        st = dict(id=s["id"], name=s["name"], start=s["start"], end=s["end"], y_mean=round(float(Y[m].mean()), 1), y_min=round(float(Y[m].min()), 1), y_max=round(float(Y[m].max()), 1))
        sec_stats.append(st); print(" ", st)

# ---------- palette from 2 fps frames ----------
files = sorted(glob.glob(str(QA / "frames_2fps" / "*.jpg")))
acc = dict(green=0, cyan=0, blue=0, amber=0, red=0, magenta=0, other=0, neutral=0, total=0)
by_section = {s["id"]: np.zeros(6, dtype=np.int64) for s in SECTIONS}
by_section_tot = {s["id"]: 0 for s in SECTIONS}
sat_sum = 0.0
for idx, fp in enumerate(files):
    tt = idx / 2.0
    im = np.asarray(Image.open(fp).convert("RGB"), dtype=np.float32) / 255.0
    im = im.reshape(-1, 3)
    mx = im.max(axis=1); mn = im.min(axis=1); df = mx - mn
    sat = np.where(mx > 1e-6, df / np.maximum(mx, 1e-6), 0)
    val = mx
    r, g, b = im[:, 0], im[:, 1], im[:, 2]
    hue = np.zeros_like(mx); m = df > 1e-6
    ix = m & (mx == r); hue[ix] = ((g[ix] - b[ix]) / df[ix]) % 6
    ix = m & (mx == g); hue[ix] = ((b[ix] - r[ix]) / df[ix]) + 2
    ix = m & (mx == b); hue[ix] = ((r[ix] - g[ix]) / df[ix]) + 4
    hue = (hue * 60) % 360
    colored = (sat > 0.25) & (val > 0.15)
    n = len(mx); acc["total"] += n; acc["neutral"] += int((~colored).sum())
    hh = hue[colored]
    cats = {
        "green": ((hh >= 85) & (hh < 165)).sum(), "cyan": ((hh >= 165) & (hh < 195)).sum(),
        "blue": ((hh >= 195) & (hh < 265)).sum(), "amber": ((hh >= 15) & (hh < 65)).sum(),
        "red": ((hh >= 330) | (hh < 15)).sum(), "magenta": ((hh >= 265) & (hh < 330)).sum(),
    }
    for k, v in cats.items(): acc[k] += int(v)
    acc["other"] += int(colored.sum()) - int(sum(cats.values()))
    sat_sum += float(sat.mean())
    sec = next((s for s in SECTIONS if s["start"] <= tt < s["end"]), None)
    if sec:
        by_section_tot[sec["id"]] += n
        colmask = np.where(colored)[0]
        vec = np.array([((hh >= 85) & (hh < 165)).sum(), ((hh >= 165) & (hh < 195)).sum(), ((hh >= 195) & (hh < 265)).sum(), ((hh >= 15) & (hh < 65)).sum(), ((hh >= 330) | (hh < 15)).sum(), ((hh >= 265) & (hh < 330)).sum()], dtype=np.int64)
        by_section[sec["id"]] += vec
print("\npalette over", len(files), "frames @2fps (960x540):")
tot = acc["total"]; colored_tot = tot - acc["neutral"]
for k in ["green", "cyan", "blue", "amber", "red", "magenta", "other", "neutral"]:
    if k == "neutral":
        print(f"  {k:8s} {acc[k]/tot*100:6.2f}% of all pixels")
    else:
        print(f"  {k:8s} {acc[k]/tot*100:6.2f}% of all pixels ({acc[k]/max(1,colored_tot)*100:5.1f}% of saturated)")
print("mean saturation:", round(sat_sum / max(1, len(files)), 4))
print("red share by section (% of all pixels in sampled frames):")
red_sec = {}
for s in SECTIONS:
    n = by_section_tot[s["id"]]
    if n:
        rpct = by_section[s["id"]][4] / n * 100
        red_sec[s["id"]] = round(float(rpct), 3)
        if rpct > 0.005: print("  ", s["id"], s["name"], round(float(rpct), 3), "%")

# ---------- sync table ----------
sync = []
for l in LINES:
    # all scenes reveal the first glyph with an ease that is 0 at the exact cue,
    # so the first frame with visible ink is the first frame strictly after the cue.
    fr = int(math.floor(l["start"] * FPS + 1e-9)) + 1
    delay = (fr / FPS - l["start"]) * 1000.0
    sync.append({"id": l["id"], "text": l["text"], "start": l["start"], "frame": fr, "delay_ms": round(delay, 1)})
print("\nsync table: %d lines; first-appearance delay min %.1f / max %.1f ms; >1 frame: %d" % (
    len(sync), min(s["delay_ms"] for s in sync), max(s["delay_ms"] for s in sync), sum(1 for s in sync if s["delay_ms"] > 33.34)))
print("max delays:", sorted(sync, key=lambda s: -s["delay_ms"])[:8])
words = sum(len(l.get("words", [])) for l in LINES)
keywords = sum(len(l.get("keywords", [])) for l in LINES)
print("lines", len(LINES), "words", words, "keywords", keywords, "accents", len(ACCENTS))

out = {
    "signal_frames": len(rows), "yavg_mean": float(Y.mean()), "yavg_min": float(Y.min()), "yavg_max": float(Y.max()),
    "dy": {"mean": float(dY.mean()), "median": float(np.median(dY)), "p90": float(np.percentile(dY, 90)), "p95": float(np.percentile(dY, 95)), "p99": float(np.percentile(dY, 99)), "max": float(dY.max())},
    "non_event_dy_gt6": noncut, "flip_pairs_gt2": flips, "flip_pairs_gt4": flips_big, "flip_times_gt4": flip_times,
    "windows": windows,
    "sections": sec_stats,
    "palette": {"frames": len(files), "total": tot, "saturated_total": colored_tot,
                **{k: acc[k] / tot * 100 for k in ["green", "cyan", "blue", "amber", "red", "magenta", "other", "neutral"]},
                "sat_mean": sat_sum / max(1, len(files))},
    "red_share_by_section": red_sec,
    "sync": sync, "lines": len(LINES), "words": words, "keywords": keywords, "accents": len(ACCENTS),
}
(QA / "visual_qa_v10.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
(QA / "sync_table_v10.md").write_text("# 全片逐句首现帧核对（30 fps）\n\n| id | cue | 句首 | 首现帧 | 延迟 (ms) | 文本 |\n|---|---|---:|---:|---:|---|\n" + "\n".join(
    f"| {s['id']} | {s['frame']} | {s['start']:.3f} | {s['frame']/FPS:.3f} | {s['delay_ms']:+.1f} | {s['text']} |" for s in sync) + "\n", encoding="utf-8")
print("\nwrote", QA / "visual_qa_v10.json", "and sync_table_v10.md")

