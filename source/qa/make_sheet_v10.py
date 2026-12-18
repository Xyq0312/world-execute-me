"""v9 AFTER-90 contact sheet (reads work/render/frames_v9)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FR = ROOT / "work" / "render" / "frames_v10"
FONT = ROOT / "work" / "render" / "fonts" / "IBMPlexMono-Medium.ttf"
INK = (5, 10, 8); GREEN = (139, 240, 174); DIM = (150, 170, 160); RED = (255, 150, 132); AMBER = (242, 196, 130)

def fmt(t): return f"{int(t // 60):02d}:{t % 60:06.3f}"
def short(t):
    if t < 15.09: return "BOOT"
    if t < 29.86: return "WORLD"
    if t < 44.37: return "GEOMETRY"
    if t < 51.58: return "CURRENT"
    if t < 60.0: return "UNION"
    if t < 74.12: return "STIM"
    if t < 88.82: return "FORMS"
    if t < 103.64: return "SWITCH"
    if t < 111.03: return "VIBRATION"
    if t < 118.52: return "ISOLATION"
    if t < 125.86: return "FRAGMENTS"
    if t < 147.62: return "ILLEGAL"
    if t < 162.76: return "COUNT TO SIX"
    if t < 177.46: return "ONLY EXEC"
    if t < 205.96: return "LOVE / REWIND"
    if t < 207.18: return "FINAL STRIKE / HELD"
    if t < 211.90: return "ENDING SUMMARY"
    return "HOLD +1.5s"
def sec_col(t):
    if 125.86 <= t < 177.46: return RED
    if 203.6 <= t < 207.18: return RED
    if 177.46 <= t < 203.6: return AMBER
    return GREEN

FULL0 = [
    0.05, 0.4, 0.9, 1.3, 1.7, 2.2, 2.7, 3.1, 3.5, 4.0, 4.6, 5.4, 6.2, 6.8, 7.4, 8.6, 9.6, 10.3, 11.2, 12.0,
    12.6, 13.2, 13.9, 14.7, 15.2, 16.5, 18.7, 20.5, 22.5, 24.5, 26.5, 28.5, 29.3, 29.88, 30.5, 31.5, 32.5, 33.2,
    33.7, 34.6, 35.8, 37.3, 38.8, 40.3, 41.5, 42.8, 43.7, 44.4, 45.0, 46.0, 47.4, 48.5, 49.2, 49.9, 50.5, 51.2,
    51.6, 52.2, 53.0, 53.6, 54.75, 55.3, 56.2, 57.0, 57.6, 58.4, 59.3, 60.1, 61.0, 62.0, 63.0, 64.2, 65.4, 66.5,
    67.5, 68.6, 69.75, 70.5, 71.5, 72.5, 73.4, 74.3, 75.5, 77.0, 78.5, 79.8, 81.3, 82.5, 83.6, 84.7, 85.6, 86.6,
    87.6, 88.5, 88.95, 89.6, 89.97,
]

KEYS = {
    90.0: "F/M LOCK → TO F TO M", 90.45: "TO F TO M", 91.74: "M LOCK", 92.2: "DO WHATEVER",
    94.1: "FROM AM", 94.66: "AM", 95.38: "PM", 95.72: "SWITCH ROLE", 97.93: "TO S TO M", 99.45: "ENTER",
    101.59: "TRANCE", 103.64: "VIBRATION", 104.39: "FEEL YOUR", 106.06: "VIBRATIONS", 108.37: "FINALLY BE",
    110.39: "COMPLETION", 111.03: "ISOLATION", 111.07: "PING 01 / 38ms", 112.49: "PING 02 / 124ms",
    113.43: "PING 03 / 389ms", 114.36: "PING 04 / 1.24s", 115.26: "PING 05 / 3.9s", 116.2: "PING 06 / TIMEOUT",
    117.64: "ISOLATION / LINK DOWN", 118.52: "FRAGMENTS", 119.5: "ERASE", 121.66: "FRAGMENTS",
    122.2: "THEN MAYBE", 125.15: "DISHEARTENED", 125.62: "EXCEPTION TEAR", 125.86: "RED EYE SLIT",
    126.066: "CHALLENGING GOD", 126.4: "THE COURT", 129.08: "YOU HAVE MADE", 130.8: "FALSE",
    131.5: "ILLEGAL", 132.64: "ARGUMENTS", 133.66: "GOD IS ALWAYS TRUE", 135.86: "APPEAL: DENIED",
    137.72: "ARMING", 140.0: "ARMING 03/12", 144.66: "T−03", 146.366: "T−02 / THE COURT",
    147.34: "T−00", 147.62: "EXECUTION 01", 150.3: "ROUND 03 / 12", 153.0: "ROUND 06 / 12", 155.7: "ROUND 09 / 12",
    158.23: "12 / 12", 159.08: "EIN", 159.58: "DOS", 159.98: "TROIS", 160.42: "NE", 160.9: "FEM",
    161.22: "LIU", 161.433: "COUNT TO SIX", 161.82: "13 / 13", 162.76: "ONLY EXECUTION", 164.2: "OTHER YOU 12",
    165.61: "EXECUTION", 167.4: "ONLY YOU", 169.32: "EXECUTION", 170.25: "HAVE YOU BACK", 172.03: "RUN THE",
    173.0: "EXECUTION", 173.89: "TRAPPED", 175.28: "TRAPPED AH", 177.46: "I'VE STUDIED", 180.08: "LO-O-OVE",
    181.15: "QUESTION ME", 184.23: "LO-O-OVE", 185.21: "ALGEBRAIC EXPRESSION", 187.9: "LO-O-OVE",
    188.59: "THOUGH YOU ARE FREE", 190.1: "I AM TRAPPED", 191.62: "LO-O-OVE", 192.62: "REWIND START",
    193.2: "UNBIND · LOVE FOLDS", 194.4: "FRAGMENTS / REASSEMBLE", 195.9: "ISOLATION / RETURN",
    197.0: "SWITCH / UNSPIN", 198.6: "DIMENSION / UNBUILD", 199.9: "WORLD / UNMAKE",
    201.5: "THE FIRST LINE", 202.45: "SEED + RISER", 203.3: "DOME 26%", 203.8: "FINAL STRIKE / T−02",
    204.5: "T−02 · COMMIT", 205.1: "T−01", 205.6: "T−00", 205.96: "LAST EXECUTION",
    206.0: "STRIKE 206.000", 206.22: "TIME HELD · 00.00", 206.55: "TIME HELD", 206.9: "RELEASE",
    207.18: "ENDING SUMMARY", 208.2: "LINE HEALS / DOME GROWS", 209.1: "WORLDS RETURNED 07 / 07",
    209.9: "ORIGIN / THE FIRST LINE", 210.3: "ALL THINGS RETURN", 210.62: "PROMPT / BEGIN AGAIN",
    210.98: "SWITCH ON…", 211.2: "SWITCH ON THE POWER LINE.", 211.8: "LAST FRAME",
}

def times():
    out = {t: "" for t in FULL0}
    out.update(KEYS)
    for k in [192.62, 193.0, 193.2, 194.8, 196.2, 197.2, 199.9, 201.8, 202.4, 203.8, 204.3, 205.4, 205.9, 206.0, 206.4, 207.9, 209.0, 210.35, 211.8]:
        out[k] = KEYS.get(k, "REWIND / SUMMARY")
    for k in [211.9, 212.1, 212.5, 212.9, 213.2, 213.38]:
        out[k] = "ENDING HOLD +1.5 s"
    for i in range(213):
        t = round(0.5 + i, 3)
        if not any(abs(t - k) < 0.14 for k in out): out[t] = ""
    return sorted(out.items())

def main():
    items = times(); cols = 10; tw = 320; th = 180; lab = 36; pad = 26; gap = 8; head = 88
    rows = (len(items) + cols - 1) // cols
    W = pad * 2 + cols * tw + (cols - 1) * gap; H = head + rows * (th + lab + gap) + pad + 24
    im = Image.new("RGB", (W, H), INK); d = ImageDraw.Draw(im)
    fbig = ImageFont.truetype(str(FONT), 26); fsub = ImageFont.truetype(str(FONT), 13)
    flab = ImageFont.truetype(str(FONT), 12); fnum = ImageFont.truetype(str(FONT), 11)
    d.text((pad, 20), "world.execute(me); — v10 / FULL FILM · 0–213.4 s", font=fbig, fill=GREEN)
    d.text((pad, 56), f"3D VOLUMETRIC REBUILD · 0.000–213.400 s (v9 + 1.5 s ending hold) · 1920×1080 · 30 fps · H.264 + AAC 48 kHz · fan-made procedural · {len(items)} FRAMES", font=fsub, fill=DIM)
    for i, (t, label) in enumerate(items):
        ix = i % cols; iy = i // cols
        x = pad + ix * (tw + gap); y = head + iy * (th + lab + gap)
        fr = max(2700, min(6356, int(round(t * 30))))
        src = Image.open(FR / f"f_{fr:05d}.png").convert("RGB").resize((tw, th), Image.LANCZOS)
        im.paste(src, (x, y)); c = sec_col(t)
        d.text((x + 2, y + th + 6), fmt(t), font=fnum, fill=c)
        d.text((x + 74, y + th + 5), short(t), font=flab, fill=(207, 222, 212))
        if label: d.text((x + 74, y + th + 19), label[:34], font=fnum, fill=(150, 170, 160))
    d.text((pad, H - 26), "v6/v7 0–90 → v9 90–211.9 → v10 +1.5 s ending hold (211.9–213.4); single continuous full render", font=fnum, fill=(120, 145, 132))
    out = ROOT / "world.execute(me)_v10_full_contact_sheet.png"
    im.save(out, optimize=True); print("saved", out.name, im.size, "items", len(items))
    last = Image.open(FR / "f_06401.png").convert("RGB")
    last.save(ROOT / "world.execute(me)_v10_full_poster.png", optimize=True)
    print("saved poster", last.size)

if __name__ == "__main__":
    main()
