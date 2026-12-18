"""Build the final 0-60 s audio timeline for the MV.
All lyric starts are acoustic/energy-refined; Whisper is used only as a prior.
Run with .venv-audio/Scripts/python.exe.
"""
import json, math
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt, hilbert, find_peaks, stft

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'timeline.json'
SR = 48000
DUR = 60.0
FPS = 30
BPM = 129.996
PERIOD = 0.4615521
OFFSET = 0.320
T_END = 59.999

def r3(x):
    return round(float(x) + 1e-12, 3)

# ---------------- beat grid ----------------
beats = []
k = 0
while True:
    t = OFFSET + k * PERIOD
    if t >= DUR:
        break
    beats.append(r3(t)); k += 1
downbeats = [beats[i] for i in range(0, len(beats), 4)]
bar_times = [0.320, 15.090, 29.861, 44.630, 59.400]

# ---------------- audio loading ----------------
y, sr = sf.read(str(ROOT / 'first65.wav'), dtype='float32')
assert sr == SR
ym = y.mean(axis=1)
ym = ym[:int(SR * DUR)]
# drums stem for accents
dy, dsr = sf.read(str(ROOT / 'stems/htdemucs_ft/drums.wav'), dtype='float32')
dm = dy.mean(axis=1) if dy.ndim > 1 else dy

def band_env(x, fs, lo, hi, order=3, smooth_ms=2.0):
    sos = butter(order, [lo / (fs / 2), hi / (fs / 2)], btype='band', output='sos')
    e = np.abs(hilbert(sosfiltfilt(sos, x)))
    w = max(1, int(fs * smooth_ms / 1000))
    return np.convolve(e, np.ones(w) / w, mode='same')

low_env = band_env(dm, dsr, 35, 130, smooth_ms=2.0)
midhi_env = band_env(dm, dsr, 1200, 5000, smooth_ms=2.0)
high_env = band_env(dm, dsr, 7000, 15000, smooth_ms=1.5)

# ---------------- energy curve (30 fps) ----------------
curve_t = np.arange(0, 1801) / 30.0
nfft = 4096
hop = 1600
# pad so frame centers land on curve_t
ypad = np.pad(ym, (nfft // 2, nfft // 2), mode='constant')
f, tt, Z = stft(ypad, fs=SR, nperseg=nfft, noverlap=nfft - hop, nfft=nfft, boundary=None, padded=False)
power = np.abs(Z) ** 2
times = tt - 0.0
# map each 30-fps frame to nearest STFT frame (hop = 1/30 s)
idx = np.clip(np.round(curve_t * (SR / hop)).astype(int), 0, power.shape[1] - 1)
def band_power(lo, hi):
    m = (f >= lo) & (f < hi)
    return power[m][:, idx].sum(axis=0)
rms = np.array([np.sqrt(np.mean(ym[max(0, int((t - .02) * SR)):min(len(ym), int((t + .02) * SR))] ** 2)) for t in curve_t])
low_p = band_power(40, 160)
mid_p = band_power(300, 3500)
high_p = band_power(4000, 12000)

def norm01(x, lo_pct=2, hi_pct=99):
    x = np.asarray(x, dtype=float)
    lo, hi = np.percentile(x, lo_pct), np.percentile(x, hi_pct)
    return np.clip((x - lo) / (hi - lo + 1e-12), 0, 1)
rms_n = norm01(rms); low_n = norm01(low_p); mid_n = norm01(mid_p); high_n = norm01(high_p)
# combined: broad-band first, with low/mid/high timbre-insensitive complement
combined = 0.45 * rms_n + 0.20 * low_n + 0.20 * mid_n + 0.15 * high_n
combined = norm01(combined, 0, 100)
energy = {
    'times': [r3(t) for t in curve_t],
    'rms': [r3(v) for v in rms_n],
    'low': [r3(v) for v in low_n],
    'mid': [r3(v) for v in mid_n],
    'high': [r3(v) for v in high_n],
    'combined': [r3(v) for v in combined],
    'method': 'original mix (first65.wav, mono, 0-60s); 30 fps frames at t=i/30; RMS 40 ms centered window; bands from 4096-pt STFT (40-160 Hz low, 300-3500 Hz mid, 4000-12000 Hz high); each channel robust min-max normalized with 2nd-99th percentile clip; combined=0.45*rms+0.20*low+0.20*mid+0.15*high, renormalized.',
}

# ---------------- drum timing / accents ----------------
# kicks: one local low-band peak per beat grid slot; absent if the beat has no kick
kicks = []
for kk in range(len(beats)):
    b = OFFSET + kk * PERIOD
    a = int(max(0, b - .07) * dsr); z = int(min(len(low_env), b + .08) * dsr)
    i = a + int(np.argmax(low_env[a:z]))
    t = i / dsr; kick_val = float(low_env[i])
    if kick_val >= 0.45 and abs(t - b) <= 0.06:
        kicks.append({'k': kk, 't': t, 'val': kick_val})
maxkick = max(q['val'] for q in kicks) if kicks else 1.0
for q in kicks:
    q['strength'] = 0.62 + 0.36 * min(1.0, q['val'] / maxkick)

def beat_peak(e, k, wl=.03, wr=.07):
    b = OFFSET + k * PERIOD
    a = int(max(0, b - wl) * dsr); z = int(min(len(e), b + wr) * dsr)
    i = a + int(np.argmax(e[a:z]))
    return i / dsr, float(e[i])

# mid-high (clap/snare) and high (hat) probes at each beat
snare_events = []; hat_events = []
snare_vals = []; high_vals = []
for k in range(len(beats)):
    ts, vs = beat_peak(midhi_env, k)
    th, vh = beat_peak(high_env, k)
    snare_vals.append((k, ts, vs)); high_vals.append((k, th, vh))
# clap/snare: accent hits on ebb/backbeats; midhi > threshold or strong even-beat fill
for k, ts, vs in snare_vals:
    if (k % 2 == 1 and vs >= 0.080) or (k % 2 == 0 and vs >= 0.150):
        snare_events.append({'t': r3(ts), 'strength': round(float(0.35 + 0.65 * min(1.0, vs / 0.274)), 3), 'k': k, 'raw': vs})
for k, th, vh in high_vals:
    if vh >= 0.045:
        hat_events.append({'t': r3(th), 'strength': round(float(0.35 + 0.65 * min(1.0, vh / 0.0624)), 3), 'k': k, 'raw': vh})

# residual statistics
grid_by_k = {q['k']: OFFSET + q['k'] * PERIOD for q in kicks}
kick_res = np.array([(q['t'] - grid_by_k[q['k']]) * 1000 for q in kicks])
snare_res = np.array([(s['t'] - (OFFSET + s['k'] * PERIOD)) * 1000 for s in snare_events if s['k'] % 2 == 1])
hat_res = np.array([(h['t'] - (OFFSET + h['k'] * PERIOD)) * 1000 for h in hat_events])
drum_timing = {
    'kick': {'n': len(kicks), 'mean_residual_ms': r3(kick_res.mean()), 'std_residual_ms': r3(kick_res.std()), 'max_abs_ms': r3(np.abs(kick_res).max()), 'definition': 'detected low-band (35-130 Hz) kick envelope peak minus beat grid'},
    'snare_clap': {'n': int(len(snare_res)), 'mean_residual_ms': r3(snare_res.mean()) if len(snare_res) else None, 'std_residual_ms': r3(snare_res.std()) if len(snare_res) else None, 'max_abs_ms': r3(np.abs(snare_res).max()) if len(snare_res) else None, 'definition': '1.2-5 kHz clap/snare-band peak minus beat grid; odd beat indices = backbeats 2 & 4'},
    'hat': {'n': int(len(hat_res)), 'mean_residual_ms': r3(hat_res.mean()) if len(hat_res) else None, 'std_residual_ms': r3(hat_res.std()) if len(hat_res) else None, 'max_abs_ms': r3(np.abs(hat_res).max()) if len(hat_res) else None, 'definition': '7-15 kHz high-band peak minus grid, accent hats only'},
    'attack_lead_ms': 14.0,
    'note': 'Beat grid is anchored to the kick transient centre (peak fit 0.31946 s + k*0.461552 s, rounded to offset 0.320 s). Low-band kick energy reaches 25% at ~0.305 s average, i.e. ~14 ms before the grid; use beat-0.014 s for strict attack sync if needed.',
}

# ---------------- lyric data (acoustic refinement) ----------------
# word entries: [surface, start, optional confidence] ; line end is explicit
L = []
def line(id, text, start, end, words, conf, consonant_lead, keywords, note='', extra=None):
    wd = []
    for i, w in enumerate(words):
        surf, st = w[0], w[1]
        wd.append({'text': surf, 'start': r3(st), 'end': r3(words[i + 1][1] if i + 1 < len(words) else end), 'emphasis': False})
    # compute keyword ranges from word indices; a keyword dict has text, idx (list), optional sub
    kws = []
    for kw in keywords:
        ids = kw['idx']; s = wd[ids[0]]['start']; e = wd[ids[-1]]['end']
        item = {'text': kw['text'], 'start': r3(s), 'end': r3(e), 'confidence': kw.get('confidence', conf), 'consonant_lead': kw.get('consonant_lead', False)}
        if 'sub' in kw:
            item['sub_onsets'] = kw['sub']
        if 'note' in kw:
            item['note'] = kw['note']
        kws.append(item)
    d = {'id': id, 'start': r3(start), 'end': r3(end), 'text': text, 'keywords': kws, 'words': wd, 'confidence': round(float(conf), 2), 'consonant_lead': bool(consonant_lead), 'note': note}
    if extra:
        d.update(extra)
    L.append(d)

line('L01', 'Switch on the power line', 0.180, 1.82,
     [('Switch', 0.180), ('on', 0.590), ('the', 0.780), ('power', 1.100), ('line', 1.480)], 0.88, True,
     [{'text': 'Switch', 'idx': [0], 'confidence': 0.9, 'consonant_lead': True}],
     'Vocal stem rises at 0.175-0.180: /s/ sibilant then vowel; first kick is at 0.318-0.329. Whisper 0.00 is wrong; wav2vec2 0.24 marks the vowel. Internal on/the/power/line from energy syllables; power is two syllables 1.10/1.29 and line starts ~1.48 (Whisper 1.32, aligners 1.66 are not onset-accurate).')
line('L02', 'Remember to put on PROTECTION', 1.920, 3.88,
     [('Remember', 1.920), ('to', 2.600), ('put', 2.840), ('on', 3.080), ('PROTECTION', 3.330)], 0.82, True,
     [{'text': 'Remember', 'idx': [0], 'confidence': 0.74, 'consonant_lead': True},
      {'text': 'PROTECTION', 'idx': [4], 'confidence': 0.79, 'consonant_lead': True}],
     'Remember: energy valley 1.893, new voiced onset 1.91-1.93, vowel 1.96; aligners 1.96. PROTECTION starts at /pr/ 3.33 (aligners 3.33) and runs through 3.88 (pro 3.33-3.48, tec 3.50-3.60, tion 3.66-3.88); Whisper 3.18 is early. to=2.60, put=2.84 (bursts at 2.59/2.84), on=3.08 (aligners put ON at 3.19-3.29, i.e. inside the vowel).')
line('L03', 'Lay down your pieces', 4.000, 5.27,
     [('Lay', 4.000), ('down', 4.450), ('your', 4.760), ('pieces', 4.930)], 0.90, True,
     [{'text': 'Lay', 'idx': [0], 'confidence': 0.92, 'consonant_lead': True}],
     'The 3.68-3.88 energy is the tail of PROTECTION. Lay starts at 4.000 (voice + /l/), vowel 4.04; aligners 4.00-4.02; Whisper 3.90 is early. down 4.45 (/d/ burst), your 4.76, pieces 4.93 (/p/ burst; ends 5.27).')
line('L04', "And let's begin OBJECT CREATION", 5.290, 7.36,
     [('And', 5.290), ("let's", 5.640), ('begin', 6.070), ('OBJECT', 6.600), ('CREATION', 6.950)], 0.80, True,
     [{'text': 'And', 'idx': [0], 'confidence': 0.82, 'consonant_lead': False},
      {'text': 'OBJECT CREATION', 'idx': [3, 4], 'confidence': 0.83, 'consonant_lead': True},
      {'text': 'OBJECT', 'idx': [3], 'confidence': 0.86, 'consonant_lead': False},
      {'text': 'CREATION', 'idx': [4], 'confidence': 0.76, 'consonant_lead': True}],
     'And onset 5.29 (energy jump from valley 5.27; aligners 5.32). let\'s starts 5.64 on the energy lobe (aligners put it 5.85 inside the syllable). begin 6.07 (burst 6.085). OBJECT 6.60 (aligners 6.57-6.61; Whisper 6.28 is early); CREATION /k/ onset 6.95, vowel 7.08 (aligners 6.92-6.98).')
line('L05', 'Fill in my data parameters', 7.440, 9.91,
     [('Fill', 7.440), ('in', 7.700), ('my', 8.150), ('data', 8.620), ('parameters', 8.940)], 0.68, True,
     [{'text': 'Fill', 'idx': [0], 'confidence': 0.70, 'consonant_lead': True}],
     'Fill: /f/ noise begins ~7.42-7.44, vowel jump at 7.48; aligners 7.40-7.44, Whisper 7.58. Internal syllables: in 7.70, my 8.15 (aligners 8.45 = late), data 8.62, parameters 8.94 (aligners 9.25 miss the first two syllables). Internal words low confidence (energy/diphthong segmentation).')
line('L06', 'INITIALIZATION', 10.250, 11.12,
     [('INITIALIZATION', 10.250)], 0.82, False,
     [{'text': 'INITIALIZATION', 'idx': [0], 'confidence': 0.80, 'consonant_lead': False}],
     'Previous "parameters" sibilant tail ends ~10.17; new vowel /I/ jumps at 10.245-10.26 (energy -14 -> -9 dB; aligners 10.26-10.29; Whisper 10.40 is late). Vowel onset, no separate consonant; high-band noise at 10.18-10.34 is previous sibilant/breath.')
line('L07', 'Set up our new world', 11.280, 12.95,
     [('Set', 11.280), ('up', 11.590), ('our', 11.800), ('new', 12.150), ('world', 12.320)], 0.62, True,
     [{'text': 'Set', 'idx': [0], 'confidence': 0.72, 'consonant_lead': True}],
     'Set: /s/ starts ~11.28 (hi-band spike 11.28-11.38), vowel 11.40-11.50; aligners 11.34 (vowel), Whisper 11.16 early. up=11.59 (strong flux 11.59), our=11.80, new=12.15, world=12.32. Internal words tentative; aligners shift our/new/world.')
line('L08', "And let's begin the SIMULATION", 12.970, 14.60,
     [('And', 12.970), ("let's", 13.250), ('begin', 13.460), ('the', 13.690), ('SIMULATION', 13.940)], 0.80, True,
     [{'text': 'And', 'idx': [0], 'confidence': 0.85, 'consonant_lead': False},
      {'text': 'SIMULATION', 'idx': [4], 'confidence': 0.80, 'consonant_lead': True}],
     'And: 12.93 valley -> 12.97 onset; aligners 13.04. let\'s 13.25, begin 13.48, the 13.69. SIMULATION: /s/ sibilant starts 13.94-13.95 (hi-band rises), vowel 14.00; aligners 14.12 mark the vowel, Whisper 13.96; ends ~14.60 with trailing /n/.')
line('L09', "If I'm a set of points", 29.880, 31.38,
     [('If', 29.880), ("I'm", 30.330), ('a', 30.610), ('set', 30.700), ('of', 30.940), ('points', 31.100)], 0.78, False,
     [{'text': 'If', 'idx': [0], 'confidence': 0.86, 'consonant_lead': False}],
     'Whisper 29.56 and the vocal-stem energy rise at 29.5-29.8 are a riser/noise leak (no stable vocal harmonics). Real vocal onsets at 29.88-29.90 (aligners 29.89-29.93, flux 29.86, energy jump 29.90). If ends with /f/ at 30.13-30.17. Internal words from energy + aligners; low confidence.')
line('L10', 'Then I will give you my DIMENSION', 31.440, 33.25,
     [('Then', 31.440), ('I', 31.670), ('will', 31.910), ('give', 32.120), ('you', 32.420), ('my', 32.640), ('DIMENSION', 32.840)], 0.86, True,
     [{'text': 'Then', 'idx': [0], 'confidence': 0.88, 'consonant_lead': True},
      {'text': 'DIMENSION', 'idx': [6], 'confidence': 0.83, 'consonant_lead': True}],
     'Then starts with strong flux at 31.445 (aligners 31.43-31.45; Whisper 31.34 early). DIMENSION: /d/ onset 32.83 (flux + hi-band), vowel 32.87; aligners 32.84-32.88; Whisper 32.76 early. Ends 33.25.')
line('L11', "If I'm a circle", 33.600, 34.92,
     [('If', 33.600), ("I'm", 33.840), ('a', 34.030), ('circle', 34.300)], 0.72, False,
     [{'text': 'If', 'idx': [0], 'confidence': 0.78, 'consonant_lead': False}],
     'If starts 33.60 (aligners 33.60-33.62; Whisper 33.38 is early; 33.51 hi-band is tail of DIMENSION "tion"). Internal I\'m/a/circle from energy nuclei; aligners place I\'m 34.11 and circle 34.48 (likely late); low confidence.')
line('L12', 'Then I will give you my CIRCUMFERENCE', 35.140, 37.25,
     [('Then', 35.140), ('I', 35.480), ('will', 35.620), ('give', 35.840), ('you', 36.120), ('my', 36.300), ('CIRCUMFERENCE', 36.510)], 0.86, True,
     [{'text': 'Then', 'idx': [0], 'confidence': 0.86, 'consonant_lead': True},
      {'text': 'CIRCUMFERENCE', 'idx': [6], 'confidence': 0.85, 'consonant_lead': True}],
     'Then starts 35.14 after valley; aligners 35.12-35.15; Whisper 34.94 early. CIRCUMFERENCE: /s/ 36.51-36.62, vowel 36.62; aligners 36.51-36.59; Whisper 36.40. Ends 37.25.')
line('L13', "If I'm a sine wave", 37.280, 38.72,
     [('If', 37.280), ("I'm", 37.450), ('a', 37.980), ('sine', 38.110), ('wave', 38.540)], 0.72, False,
     [{'text': 'If', 'idx': [0], 'confidence': 0.76, 'consonant_lead': False},
      {'text': 'sine', 'idx': [3], 'confidence': 0.71, 'consonant_lead': True}],
     'If starts ~37.28-37.30 (aligners 37.28-37.34; Whisper 37.24); the 37.19-37.25 hi-band spike is the tail of CIRCUMFERENCE. Internal words tentative (I\'m 37.45, a 37.98, sine 38.11, wave 38.54).')
line('L14', 'Then you can sit on all my TANGENTS', 38.820, 40.86,
     [('Then', 38.820), ('you', 39.060), ('can', 39.290), ('sit', 39.510), ('on', 39.850), ('all', 40.090), ('my', 40.210), ('TANGENTS', 40.500)], 0.87, True,
     [{'text': 'Then', 'idx': [0], 'confidence': 0.88, 'consonant_lead': True},
      {'text': 'TANGENTS', 'idx': [7], 'confidence': 0.85, 'consonant_lead': True}],
     'Then starts 38.82 (flux 38.83; aligners 38.82-38.84; Whisper 38.74 early). TANGENTS: /t/ onset 40.50 (aligners 40.46-40.50; Whisper 40.32 early); /dʒ/ fricative 40.64-40.70; ends 40.86. Internal words follow aligners and match energy lobes.')
line('L15', 'If I approach infinity', 40.880, 42.44,
     [('If', 40.880), ('I', 41.140), ('approach', 41.360), ('infinity', 41.660)], 0.70, False,
     [{'text': 'If', 'idx': [0], 'confidence': 0.72, 'consonant_lead': False},
      {'text': 'infinity', 'idx': [3], 'confidence': 0.72, 'consonant_lead': False}],
     'TANGENTS ends ~40.86; new vocal /I/ starts 40.88 (flux 40.89; aligners disagree 40.76/41.00 because windows overlap); /f/ 41.04-41.12; I=41.14; approach=41.36; infinity=41.66; final "-ty" extends to ~42.44.')
line('L16', 'Then you can be my LIMITATIONS', 42.520, 44.25,
     [('Then', 42.520), ('you', 42.780), ('can', 43.000), ('be', 43.230), ('my', 43.470), ('LIMITATIONS', 43.640)], 0.84, True,
     [{'text': 'Then', 'idx': [0], 'confidence': 0.82, 'consonant_lead': True},
      {'text': 'LIMITATIONS', 'idx': [5], 'confidence': 0.78, 'consonant_lead': True}],
     'The 42.16-42.44 lobe is the final "-ty" of infinity (/t/ burst 42.16); Then starts at 42.52 (aligners 42.52; Whisper 42.26 early). LIMITATIONS: /l/ onset 43.64 (aligners 43.63-43.75; Whisper 43.56), vowel 43.72; ends 44.25.')
line('L17', 'Switch my current', 44.390, 45.98,
     [('Switch', 44.390), ('my', 45.070), ('current', 45.480)], 0.86, True,
     [{'text': 'Switch my current', 'idx': [0, 1, 2], 'confidence': 0.85, 'consonant_lead': True},
      {'text': 'Switch', 'idx': [0], 'confidence': 0.88, 'consonant_lead': True},
      {'text': 'current', 'idx': [2], 'confidence': 0.82, 'consonant_lead': True}],
     'LIMITATIONS tail decays 44.25-44.37; Switch /s/ sibilant starts 44.39 (hi-band jump 44.43), vowel 44.43; aligners 44.51-44.55; Whisper 43.96 is early. my=45.07 (lobe 45.07-45.39), current=45.48 (/k/ 45.47). Ends 45.98.')
line('L18', 'To AC to DC', 46.200, 47.86,
     [('To', 46.200), ('AC', 46.360), ('to', 47.100), ('DC', 47.380)], 0.74, True,
     [{'text': 'AC', 'idx': [1], 'confidence': 0.70, 'consonant_lead': False, 'sub': [{'text': 'A', 'start': 46.360}, {'text': 'C', 'start': 46.500}], 'note': 'A vowel onset 46.36; C /s/ sibilant onset 46.50 (aligner letters A@46.55, C@46.67 are later; ±40 ms uncertainty).'},
      {'text': 'DC', 'idx': [3], 'confidence': 0.80, 'consonant_lead': True, 'sub': [{'text': 'D', 'start': 47.380}, {'text': 'C', 'start': 47.520}], 'note': 'D onset 47.38; C /s/ sibilant 47.52; aligner D@47.40, C@47.60.'},
      {'text': 'To', 'idx': [0], 'confidence': 0.84, 'consonant_lead': True}],
     'To: /t/ burst 46.20-46.24, vowel 46.26-46.36. AC: A vowel 46.36-46.50, C /s/ 46.50-46.72 + vowel to 46.90 (aligners put A at 46.55 and C at 46.67; energy places the two syllables earlier; AC start 46.36 is the least certain keyword onset, beware ±2 frames). to=47.10 (/t/ burst 47.10-47.14), DC: D 47.38 (/d/ burst), C 47.52 (/s/). Ends 47.88.')
line('L19', 'And then blind my vision', 47.870, 49.62,
     [('And', 47.870), ('then', 48.060), ('blind', 48.320), ('my', 48.790), ('vision', 49.240)], 0.78, True,
     [{'text': 'And then blind my vision', 'idx': [0, 1, 2, 3, 4], 'confidence': 0.76, 'consonant_lead': False},
      {'text': 'blind', 'idx': [2], 'confidence': 0.82, 'consonant_lead': True},
      {'text': 'vision', 'idx': [4], 'confidence': 0.85, 'consonant_lead': True}],
     'DC vowel ends ~47.84; And begins ~47.87-47.89 (aligners 47.88-47.92; Whisper 47.70 early). then 48.06 (hi-band jump 48.06), blind 48.32 (/b/ onset; aligners 48.32-48.35; Whisper 47.96 early), my 48.79, vision 49.24 (/v/ onset; aligners 49.24-49.26; Whisper 48.84).')
line('L20', 'So dizzy so dizzy', 49.820, 51.52,
     [('So', 49.820), ('dizzy', 50.150), ('so', 50.750), ('dizzy', 51.090)], 0.90, True,
     [{'text': 'So dizzy (1)', 'idx': [0, 1], 'confidence': 0.91, 'consonant_lead': True},
      {'text': 'So dizzy (2)', 'idx': [2, 3], 'confidence': 0.90, 'consonant_lead': True},
      {'text': 'dizzy (1)', 'idx': [1], 'confidence': 0.88, 'consonant_lead': True},
      {'text': 'dizzy (2)', 'idx': [3], 'confidence': 0.87, 'consonant_lead': True}],
     'So1: /s/ sibilant 49.82-49.91 (hi-band 34), vowel 49.93; aligners base/MMS 49.86; large 49.44 and Whisper 49.58 are wrong. dizzy1: /d/ 50.15, /z/ 50.31-50.41, final vowel 50.43-50.55 (aligners 50.17; Whisper 49.88). So2: /s/ 50.75-50.82 (hi-band 35), vowel 50.85 (aligners 50.79; large 50.43 wrong; Whisper 50.52 early). dizzy2: 51.09 (/d/), /z/ 51.27-51.33, vowel 51.35-51.50 (aligners 51.12).')
line('L21', 'Oh we can travel', 51.580, 53.30,
     [('Oh', 51.580), ('we', 51.770), ('can', 52.390), ('travel', 52.850)], 0.74, False,
     [{'text': 'Oh we can travel', 'idx': [0, 1, 2, 3], 'confidence': 0.75, 'consonant_lead': False},
      {'text': 'Oh', 'idx': [0], 'confidence': 0.84, 'consonant_lead': False},
      {'text': 'travel', 'idx': [3], 'confidence': 0.74, 'consonant_lead': True}],
     'dizzy2 ends ~51.51; Oh vowel onset 51.58-51.59 (energy rises, aligners 51.64; Whisper 51.36 early). Internal we 51.77 (aligners 52.03 late), can 52.39 (/k/ burst), travel 52.85 (aligners 52.88). Internal word assignment less certain than line start.')
line('L22', 'To A.D. to B.C.', 53.550, 55.22,
     [('To', 53.550), ('A.D.', 53.890), ('to', 54.490), ('B.C.', 54.770)], 0.76, True,
     [{'text': 'A.D.', 'idx': [1], 'confidence': 0.72, 'consonant_lead': False, 'sub': [{'text': 'A', 'start': 53.890}, {'text': 'D', 'start': 54.070}], 'note': 'A vowel onset 53.89; D onset 54.07; aligners A@53.97, D@54.05 (A onset uncertain ±30 ms).'},
      {'text': 'B.C.', 'idx': [3], 'confidence': 0.80, 'consonant_lead': True, 'sub': [{'text': 'B', 'start': 54.770}, {'text': 'C', 'start': 54.890}], 'note': 'B onset 54.77; C /s/ sibilant 54.89; aligners B@54.79, C@54.99.'},
      {'text': 'To', 'idx': [0], 'confidence': 0.85, 'consonant_lead': True}],
     'travel ends ~53.30; To: /t/ 53.55-53.61 (aligners 53.56), vowel 53.63-53.85. A.D.: A vowel 53.89-54.04, D 54.07-54.25 (aligners A@53.97, D@54.05). to 54.49. B.C.: B 54.77-54.88, C /s/ 54.89-55.0 + vowel to 55.15 (aligners B@54.79, C@54.99). Ends 55.22.')
line('L23', 'And we can unite', 55.260, 57.04,
     [('And', 55.260), ('we', 55.670), ('can', 56.080), ('unite', 56.640)], 0.80, True,
     [{'text': 'And we can unite', 'idx': [0, 1, 2, 3], 'confidence': 0.79, 'consonant_lead': False},
      {'text': 'unite', 'idx': [3], 'confidence': 0.80, 'consonant_lead': False}],
     'B.C. ends ~55.22; And onset 55.26 after valley (aligners 55.28-55.34; Whisper 55.04 early); we 55.67; can 56.08 (/k/ burst 56.08; aligners 56.11); unite 56.64 (energy rise 56.62; aligners 56.66). Ends 57.04.')
line('L24', 'So deeply so deeply', 57.210, 58.93,
     [('So', 57.210), ('deeply', 57.520), ('so', 58.090), ('deeply', 58.460)], 0.88, True,
     [{'text': 'So deeply (1)', 'idx': [0, 1], 'confidence': 0.87, 'consonant_lead': True},
      {'text': 'So deeply (2)', 'idx': [2, 3], 'confidence': 0.86, 'consonant_lead': True},
      {'text': 'deeply (1)', 'idx': [1], 'confidence': 0.86, 'consonant_lead': True},
      {'text': 'deeply (2)', 'idx': [3], 'confidence': 0.86, 'consonant_lead': True}],
     'unite ends 57.04; So1 /s/ 57.21-57.32 (hi-band 32), vowel 57.33 (aligners 57.26; Whisper 56.88 early). deeply1: /d/ 57.52, vowel 57.57-57.67, -ly 57.79-57.97 (aligners 57.51). So2 /s/ 58.09-58.21, vowel 58.25 (aligners 58.17). deeply2: /d/ 58.46, vowel 58.49-58.57, -ly 58.73-58.93 (aligners 58.44-58.46).')
line('L25', 'If I can', 59.390, 60.300,
     [('If', 59.390), ('I', 59.860), ('can', 60.040)], 0.80, False,
     [{'text': 'If I can', 'idx': [0, 1, 2], 'confidence': 0.78, 'consonant_lead': False, 'note': 'Vocal onset 59.39 coincides with the 59.40 drop. "If" = vowel /I/ 59.39-59.63 + /f/ 59.66-59.84; I=59.86; can=60.04 (/k/ burst) -> last word starts just after 60.0. Whisper 58.96 is 0.43 s early (inter-phrase gap); corrected-lyrics CTC aligns IF 59.52-59.56.'}],
     'CORRECTED vs prompt: actual first "If" is at 59.39, NOT 58.96. 58.96-59.37 is an inter-phrase gap (vocal stem near silence, -30 to -38 dB; 58.73-58.93 is the -ly of deeply2). New harmonics + /I/ start 59.39-59.41, energy jumps -23.8 -> -16.6 dB, exactly with the new 59.40 synth layer. Correct official text is "If I can, if I can, give you all the STIMULATIONS" (not "If I can live"). First "If I can": If 59.39 (/f/ 59.66-59.84), I 59.86, can 60.04. The 2nd "If I can" and STIMULATIONS are in post_60_preview.',
     {'crosses_60': True})

# post-60 preview (outside requested 0-60 body; added because lead asked for STIMULATIONS)
post60 = [
    {'id': 'P01', 'start': 60.330, 'end': 60.950, 'text': 'If I can (repeat)', 'confidence': 0.66, 'words': [{'text': 'If', 'start': 60.330, 'end': 60.550}, {'text': 'I', 'start': 60.770, 'end': 60.930}, {'text': 'can', 'start': 60.950, 'end': 61.180}], 'note': 'Energy lobes: If = vowel 60.33-60.50 + /f/ 60.55-60.75; I = 60.77-60.93; can = 60.95-61.18. Corrected-lyrics CTC IF@60.43, I@60.85, CAN@61.01.'},
    {'id': 'P02', 'start': 61.210, 'end': 61.860, 'text': 'give you all the', 'confidence': 0.62, 'words': [{'text': 'give', 'start': 61.210, 'end': 61.420}, {'text': 'you', 'start': 61.420, 'end': 61.620}, {'text': 'all', 'start': 61.620, 'end': 61.760}, {'text': 'the', 'start': 61.760, 'end': 61.860}], 'note': 'Tentative mapping of four fast syllables; corrected-lyrics CTC drifts here by ~1 syllable (GIVE 61.29, YOU 61.51, ALL 61.78), so word boundaries are lower confidence than STIMULATIONS onset.'},
    {'id': 'P03', 'start': 61.860, 'end': 63.000, 'text': 'STIMULATIONS', 'confidence': 0.78, 'keywords': [{'text': 'STIMULATIONS', 'start': 61.860, 'end': 63.000, 'confidence': 0.78, 'consonant_lead': True}], 'note': 'Starts with /s/ sibilant burst at 61.86-61.94 (hi-band peak 31 at 61.90, mid drops to 28); vowel 61.95; aligns with Whisper 61.90 and FMV LRC ~61.91. Corrected-lyrics CTC puts 62.38 because it drifts on "all the"; trust acoustic sibilant + Whisper/LRC here.'},
]

# ---------------- accents ----------------
acc = []
# all kicks
for q in kicks:
    acc.append({'t': r3(q['t']), 'strength': round(float(q['strength']), 3), 'kind': 'kick', 'beat_index': int(q['k']), 'note': 'four-on-the-floor low-band kick peak'})
# snare/clap events
for s in snare_events:
    acc.append({'t': r3(s['t']), 'strength': round(float(s['strength']), 3), 'kind': 'snare', 'beat_index': int(s['k']), 'note': 'clap/snare-band (1.2-5 kHz) hit; backbeats 2/4 plus strong fills'})
# accent hats
for h in hat_events:
    acc.append({'t': r3(h['t']), 'strength': round(float(h['strength']), 3), 'kind': 'hat', 'beat_index': int(h['k']), 'note': 'accent/open high-band (7-15 kHz) hit'})
# structural / synth events (manually verified)
struct = [
    ('section', 0.175, 0.78, 'lead-in + first vocal /s/; music starts from silence', 'lead_in'),
    ('section', 0.318, 0.92, 'first downbeat / first kick + bass D; full groove starts', 'downbeat_0'),
    ('section', 14.170, 0.55, 'drum break starts (kick missing at k=30/31; no drums 14.17-15.09)', 'drum_break'),
    ('section', 14.170, 0.62, '2-beat riser/fill (14.17-15.09) into instrumental drop', 'riser'),
    ('section', 15.090, 1.00, 'DROP: instrumental section, bass+synth+hat layer enters; drums return k=32', 'drop_1'),
    ('synth', 15.090, 0.95, 'main synth/other layer enters (other stem -44 dB -> -18 dB)', 'layer_in'),
    ('synth', 22.475, 0.58, '4-bar motif reset k=48: brighter percussion / lighter kick in instrumental', 'motif'),
    ('section', 29.390, 0.64, 'snare/clap fill + riser (29.39-29.86) into vocal re-entry', 'riser'),
    ('section', 29.861, 0.96, 'SECTION: vocal re-entry ("If I\'m..."); bass drops out for 4 bars', 'drop_2_vocal'),
    ('synth', 29.861, 0.86, 'bass layer OUT (bass stem -15 dB -> -27/-38 dB for 4 bars); lead vocal + other carry', 'bass_out'),
    ('synth', 37.245, 0.86, 'bass returns full level + 4-bar harmonic lift; sine-wave couplet', 'bass_return'),
    ('section', 40.938, 0.68, 'infinity couplet downbeat; snare/clap fill at 40.94', 'sub_section'),
    ('section', 44.630, 0.94, 'SECTION: new dense synth/hat layer, full energy; "Switch my current" pickup started 44.39', 'drop_3'),
    ('synth', 44.630, 0.86, 'high-band/synth layer enters; high-band stem energy lifts for new section', 'layer_in'),
    ('section', 52.015, 0.66, '4-bar harmonic reset; "Oh we can travel" pickup began 51.58', 'sub_section'),
    ('section', 58.630, 0.70, 'pre-drop riser/build 58.63-59.40; kick omitted at 58.94 (k=127)', 'riser'),
    ('section', 59.400, 1.00, 'DROP/lift: new synth+noise layer enters; simultaneous first "If" vocal onset 59.39', 'drop_4'),
    ('synth', 59.400, 0.92, 'new bright synth/noise layer enters (other stem energy jump)', 'layer_in'),
]
for kind, t, st, note, tag in struct:
    acc.append({'t': r3(t), 'strength': round(float(st), 3), 'kind': kind, 'tag': tag, 'note': note})
# vocal accents: line starts + keywords
vocal_accent_times = {
    'L01': 0.180, 'L02': 1.920, 'PROTECTION': 3.330, 'L03': 4.000, 'L04': 5.290,
    'OBJECT CREATION': 6.600, 'L05': 7.440, 'INITIALIZATION': 10.250, 'Set': 11.280,
    'L08': 12.970, 'SIMULATION': 13.940, 'L09': 29.880, 'L10': 31.440, 'DIMENSION': 32.840,
    'L11': 33.600, 'L12': 35.140, 'CIRCUMFERENCE': 36.510, 'L13': 37.280, 'L14': 38.820,
    'TANGENTS': 40.500, 'L15': 40.880, 'L16': 42.520, 'LIMITATIONS': 43.640,
    'Switch my current': 44.390, 'AC': 46.360, 'DC': 47.380, 'L19': 47.870, 'blind': 48.320,
    'vision': 49.240, 'So dizzy (1)': 49.820, 'So dizzy (2)': 50.750, 'L21': 51.580,
    'A.D.': 53.890, 'B.C.': 54.770, 'L23': 55.260, 'unite': 56.640, 'L24': 57.210,
    'deeply (1)': 57.520, 'deeply (2)': 58.460, 'If I can': 59.390,
}
for name, t in vocal_accent_times.items():
    st = 0.88 if name in {'PROTECTION', 'OBJECT CREATION', 'INITIALIZATION', 'SIMULATION', 'DIMENSION', 'CIRCUMFERENCE', 'TANGENTS', 'LIMITATIONS', 'Switch my current', 'So dizzy (1)', 'So dizzy (2)', 'If I can'} else 0.72
    acc.append({'t': r3(t), 'strength': st, 'kind': 'vocal', 'tag': name, 'note': 'vocal onset / keyword accent'})
acc.sort(key=lambda z: (z['t'], z['kind']))

# ---------------- sections & motif variations ----------------
sections = [
    {'start': 0.000, 'end': 15.090, 'name': '唤醒 / 创建 · Switch-on & creation', 'name_en': 'Awakening / creation', 'bars': 8,
     'energy': 0.0, 'evidence': 'Vocal enters 0.180; first downbeat/kick 0.320; 8 bars of sung instructions; drums vanish for the last 2 beats (14.17-15.09) before the drop.'},
    {'start': 15.090, 'end': 29.861, 'name': '器乐模拟展开 · Instrumental simulation', 'name_en': 'Instrumental simulation', 'bars': 8,
     'energy': 0.0, 'evidence': 'At 15.09 synth+hat layer and bass jump in (other stem -44 -> -18 dB) while vocal stem drops to -40 dB / noise floor; no lead vocal until 29.88.'},
    {'start': 29.861, 'end': 44.630, 'name': '几何测量 · Geometry / measurement', 'name_en': 'Geometry / measurement', 'bars': 8,
     'energy': 0.0, 'evidence': 'Lead vocal returns at 29.88; bass disappears for four bars (29.86-37.24), then returns at 37.245 on the sine-wave couplet. Two-bar couplet boundaries at 33.553 / 37.245 / 40.938.'},
    {'start': 44.630, 'end': 59.400, 'name': '电流 / 时空 / 融合 · Current / spacetime / fusion', 'name_en': 'Current / spacetime / fusion', 'bars': 8,
     'energy': 0.0, 'evidence': 'New dense high-band/synth layer from 44.63; vocal pickup "Switch" begins 44.39 just before the bar. Two 4-bar halves start 44.63 and 52.015.'},
    {'start': 59.400, 'end': 60.000, 'name': '副歌抬升 / 下一段 · Lift into "If I can..."', 'name_en': 'Drop / next section', 'bars': 0,
     'energy': 0.0, 'evidence': 'New synth/noise layer and full high-band energy from 59.399-59.403; first "If" vocal onset 59.39. Only the first 0.6 s of this section lies in the requested 60 s; continues past 60.0 (STIMULATIONS 61.86).'},
]
for s in sections:
    m = (curve_t >= s['start']) & (curve_t < s['end'])
    if not m.any():
        m = np.zeros_like(curve_t, dtype=bool); m[-1] = True
    s['energy'] = r3(combined[m].mean())
    s['energy_peak'] = r3(combined[m].max())
    s['rms_mean'] = r3(rms_n[m].mean())
    s['low_mean'] = r3(low_n[m].mean()); s['mid_mean'] = r3(mid_n[m].mean()); s['high_mean'] = r3(high_n[m].mean())
motif = [
    {'t': 0.320, 'type': 'downbeat', 'bars': 0, 'note': 'first downbeat; vocal pickup 0.180 ahead'},
    {'t': 7.705, 'type': '4-bar / half of verse', 'bars': 4, 'note': 'Fill / data / Initialization / Set-up couplet starts; second 4-bar block of section 1'},
    {'t': 15.090, 'type': '8-bar section / drop', 'bars': 8, 'note': 'instrumental section'},
    {'t': 22.475, 'type': '4-bar motif', 'bars': 4, 'note': 'mid-instrumental reset: brighter percussion, lighter kick; 2nd 4-bar block'},
    {'t': 29.861, 'type': '8-bar section / vocal return', 'bars': 8, 'note': 'geometry section, bass out'},
    {'t': 33.553, 'type': '2-bar couplet', 'bars': 2, 'note': 'circle / circumference couplet'},
    {'t': 37.245, 'type': '4-bar motif / bass return', 'bars': 4, 'note': 'sine-wave / tangents couplet, bass back in'},
    {'t': 40.938, 'type': '2-bar couplet', 'bars': 2, 'note': 'infinity / limitations couplet'},
    {'t': 44.630, 'type': '8-bar section / drop', 'bars': 8, 'note': 'current / spacetime / fusion'},
    {'t': 52.015, 'type': '4-bar motif', 'bars': 4, 'note': 'second 4-bar block; Oh-we-can-travel pickup began 51.58'},
    {'t': 59.400, 'type': '8-bar section / drop', 'bars': 8, 'note': 'lift into "If I can, if I can..."'},
]
cuts = [
    {'t': 0.320, 'type': 'hard_cut', 'priority': 1, 'note': 'first downbeat; start all rhythmic cuts on the grid'},
    {'t': 15.090, 'type': 'hard_cut', 'priority': 1, 'note': 'instrumental drop / section change; strongest contrast in first half'},
    {'t': 22.475, 'type': 'soft_cut', 'priority': 2, 'note': 'instrumental 4-bar motif variation; optional sub-cut'},
    {'t': 29.861, 'type': 'hard_cut', 'priority': 1, 'note': 'vocal re-entry + bass drop-out; big visual reset'},
    {'t': 33.553, 'type': 'beat_cut', 'priority': 2, 'note': 'circle couplet downbeat'},
    {'t': 37.245, 'type': 'hard_cut', 'priority': 1, 'note': 'bass returns; sine-wave couplet; energy/brightness step'},
    {'t': 40.938, 'type': 'beat_cut', 'priority': 2, 'note': 'infinity couplet downbeat'},
    {'t': 44.630, 'type': 'hard_cut', 'priority': 1, 'note': 'section change; dense synth/hat layer, energy lift'},
    {'t': 52.015, 'type': 'soft_cut', 'priority': 2, 'note': '4-bar harmonic reset; pickup begins 51.58'},
    {'t': 59.400, 'type': 'hard_cut', 'priority': 1, 'note': 'final drop/lift in 0-60 window; first "If" vocal simultaneously at 59.39'},
    {'t': 14.170, 'type': 'break', 'priority': 3, 'note': '2-beat drum break / riser; optional pre-drop cut'},
    {'t': 58.940, 'type': 'break', 'priority': 3, 'note': 'one-beat kick dropout before the 59.40 drop'},
]

# ---------------- vocal_onsets & summary tables ----------------
vocal_onsets = [q['start'] for q in L]
vocal_onsets_detail = [{'line_id': q['id'], 't': q['start'], 'text': q['text'], 'confidence': q['confidence'], 'consonant_lead': q['consonant_lead']} for q in L]

# keyword flat list
keyword_summary = []
for q in L:
    for kw in q['keywords']:
        keyword_summary.append({'line_id': q['id'], **kw})
for p in post60:
    for kw in p.get('keywords', []):
        keyword_summary.append({'line_id': p['id'], 'post_60': True, **kw})

notes = (
    '0-60 s timeline for Mili - world.execute(me);, 30 fps. Times in seconds, rounded to 3 decimals. '
    'Beat grid: 130 BPM DAW tempo, fitted period 0.4615521 s (129.996 BPM), beat_offset 0.320 s anchored to kick transient centre; 4/4, downbeats every 4 beats; sequence starts at 0.320 (music onset 0.175, vocal onset 0.180). '
    'Methods: Demucs htdemucs_ft 4-stem separation on first65.wav; vocal onsets refined on the isolated vocal stem using 30-fps energy minima, 2.5 ms RMS/log-mel superflux and band energy; cross-checked with character-level wav2vec2-base, wav2vec2-large and MMS_FA CTC forced alignment on the same vocal stem, plus faster-whisper large-v3. '
    'Whisper is early by 0.10-0.44 s on many lines and was never used as the final onset. '
    'Major corrections: Switch 0.18 (not 0.00); Remember 1.92 (not 1.84); PROTECTION 3.33; Lay 4.00; OBJECT 6.60; SIMULATION 13.94 (sibilant; aligner vowel 14.12); If I\'m a set of points 29.88 (not 29.56: 29.5-29.8 is a riser leak); TANGENTS 40.50; Switch my current 44.39 (/s/; aligner 44.51); So dizzy #1 49.82, #2 50.75 (sibilant onsets); A.D. 53.89; B.C. 54.77; If I can 59.39 (NOT 58.96; see below). '
    'CRITICAL: "If I can" actually starts at 59.39 with vowel /I/, followed by /f/ 59.66-59.84, I at 59.86, can at 60.04. 58.96-59.37 is a gap; 58.73-58.93 is the final "-ly" of deeply2. This coincidentally aligns with the 59.40 drop. The prompt\'s ~58.96 was Whisper\'s early boundary. Official text (Genius, FMV LRC, Mili Wiki) is "If I can, if I can, give you all the STIMULATIONS" - there is no "live". '
    'STIMULATIONS is outside 60 s at 61.86 (sibilant /s/) and is provided in post_60_preview; second "If I can" starts 60.33. '
    'Energy curve is computed from the original mix, not stems, at 30 fps. Accents: all 126 detected kicks (actual peak times, 0.46 s grid residual std 7.2 ms), backbeat clap/snare band hits and strong fills, accent hats, structural drop/fill/synth and vocal accents. '
    'Uncertainties: phrase starts with clear gaps/sibilants are within ~1 frame; internal function words, especially L07, L11, L13, L21, L22 and L18 AC, are best estimates and can be 1-3 frames off; aligners disagree there because of singing. '
    'See ALIGN_REPORT.md for per-line methods, residuals and confidence caveats.'
)

timeline = {
    'file': 'work/analysis/timeline.json',
    'fps': FPS,
    'duration': 60.0,
    'bpm': BPM,
    'beat_period': PERIOD,
    'beat_offset': OFFSET,
    'time_signature': '4/4',
    'beats': beats,
    'downbeats': downbeats,
    'bar_boundaries_4bar': [0.320, 7.705, 15.090, 22.475, 29.861, 37.245, 44.630, 52.015, 59.400],
    'sections': sections,
    'motif_variations': motif,
    'accents': acc,
    'vocal_onsets': vocal_onsets,
    'vocal_onsets_detail': vocal_onsets_detail,
    'music_onset': 0.175,
    'vocal_onset_first': 0.180,
    'first_downbeat': 0.320,
    'critical_corrections': {
        'if_i_can': {'final_start': 59.390, 'whisper_value': 58.960, 'corrected': True,
                     'note': '58.96-59.37 is inter-phrase silence; 58.73-58.93 is the final "-ly" of deeply2; /I/ onset is 59.39, /f/ 59.66-59.84, I 59.86, can 60.04. Coincides with the 59.40 drop.'},
        'stimulations': {'final_start': 61.860, 'inside_0_60': False, 'whisper_value': 61.900,
                         'note': 'post-60 preview; /s/ sibilant 61.86-61.94. Official line is "If I can, if I can, give you all the STIMULATIONS".'},
        'whisper_bias': 'Whisper large-v3 starts are 0.02-0.43 s early on 20/25 phrase starts; they were not used as final values.',
    },
    'lyrics': L,
    'keywords': keyword_summary,
    'post_60_preview': post60,
    'energy_curve': energy,
    'cuts_suggested': cuts,
    'beat_fit': {
        'method': 'Robust linear fit of 126 detected isolated-drum kick envelope peaks (35-130 Hz Hilbert envelope) to beat index k; outliers removed; period fixed across 0-60 s.',
        'kick_peak_offset_fitted': 0.31946,
        'kick_period_fitted': 0.4615521,
        'bpm_fitted': 129.99616,
        'grid_offset_used': OFFSET,
        'grid_period_used': PERIOD,
        'kick_peaks_used': len(kicks),
        'residual_std_ms': r3(kick_res.std()),
        'residual_max_abs_ms': r3(np.abs(kick_res).max()),
        'attack_lead_ms': 14.0,
        'note': 'Beat times are kick-transient centres (peak grid). Percussive attacks (25% low-band energy) begin about 14 ms earlier: use beat-0.014 for strict onset alignment. Fitted peak offset 0.31946 vs used 0.320 adds only 0.5 ms mean bias.',
    },
    'drum_timing': drum_timing,
    'methodology': {
        'source': '音源/Mili - world.execute (me) ;.flac; 48 kHz extract work/analysis/first65.wav (0-65 s)',
        'separation': 'Demucs htdemucs_ft (4-model bag, CPU) -> work/analysis/stems/htdemucs_ft/{vocals,drums,bass,other}.wav; vocal stem resampled to 48 kHz for onset analysis (vocals48k.wav)',
        'vocal_onset': 'isolated vocal stem: 48 kHz STFT (win 1024, n_fft 2048, hop 120 = 2.5 ms), band energy (70-300, 300-3500, 3500-12000 Hz), log-mel superflux, RMS minima/maxima; onset = first rise after local minimum or sibilant/plosive burst preceding vowel; sub-frame RMS minima checked at 1/30 s grid',
        'cross_checks': ['whisper large-v3 (mix + vocal stem, word timestamps)', 'wav2vec2-base CTC forced alignment (char-level, vocal stem)', 'wav2vec2-large CTC forced alignment (char-level, vocal stem)', 'MMS_FA CTC forced alignment (phoneme-level, vocal stem)', 'original-mix full-band/hi-band energy at candidate onsets', 'hand-check of spectrograms around each line'],
        'beat': 'kick peaks from isolated drums stem (35-130 Hz Hilbert envelope), robust linear regression; downbeat phase from 4-bar harmonic rhythm (bass roots D-Bb-G-A) and clap/snare backbeat pattern',
        'energy': energy['method'],
    },
    'notes': notes,
}
OUT.write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding='utf-8')
print('wrote', OUT, OUT.stat().st_size, 'bytes')
print('beats', len(beats), beats[:4], beats[-3:], 'downbeats', len(downbeats), downbeats[-3:])
print('sections', [(s['start'], s['end'], s['energy']) for s in sections])
print('accents', len(acc), 'kicks', len(kicks), 'snare', len(snare_events), 'hats', len(hat_events))
print('drum_timing', json.dumps(drum_timing, ensure_ascii=False))
print('lyrics', len(L), 'keywords', len(keyword_summary))
