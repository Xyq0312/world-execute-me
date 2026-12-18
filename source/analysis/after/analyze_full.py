"""Full-song energy curve (30 fps) + 130 BPM beat-grid verification + drum accents.

Energy: original mix (master48k_mono.wav), 30 fps frames t=i/30 (i=0..6357, 0..211.9 s),
RMS 40 ms centered window; 4096-pt STFT bands low 40-160, mid 300-3500, high 4000-12000;
2-99 percentile robust normalization over the FULL song; combined = .45*rms+.20*low+.20*mid+.15*high.

Drums: if --drums (htdemucs drums stem for 60-212 s) exists, detect kick/snare/hat for beats
k>=130 (60.32 s ...); 0-60 accents are copied from the previous timeline (same method, ft stem).
Fallback if no drums stem: full-mix low/mid/high bands (marked in output).
"""
import argparse, json
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt, hilbert, find_peaks, stft

ROOT = Path(__file__).resolve().parent
OFFSET = 0.320
PERIOD = 0.4615521
DUR = 211.906667
NB = 459                      # beats k=0..458 (0.320 .. 211.711); next would be 212.17 > end
N_ENERGY = 6358               # i=0..6357 -> 0.000..211.900

def r3(v): return round(float(v), 3)

def band_env(y, sr, lo, hi, ms=2.0, order=3):
    sos = butter(order, [lo / (sr / 2), hi / (sr / 2)], btype='band', output='sos')
    e = np.abs(hilbert(sosfiltfilt(sos, y)))
    w = max(1, int(sr * ms / 1000))
    return np.convolve(e, np.ones(w) / w, mode='same')

def energy_curve(mix_path):
    ym, sr = sf.read(str(mix_path), dtype='float32')
    if ym.ndim > 1: ym = ym.mean(axis=1)
    curve_t = np.arange(N_ENERGY) / 30.0
    nfft = 4096; hop = 1600
    ypad = np.pad(ym, (nfft // 2, nfft // 2), mode='constant')
    f, tt, Z = stft(ypad, fs=sr, nperseg=nfft, noverlap=nfft - hop, nfft=nfft, boundary=None, padded=False)
    power = np.abs(Z) ** 2
    idx = np.clip(np.round(curve_t * (sr / hop)).astype(int), 0, power.shape[1] - 1)
    def band_power(lo, hi):
        m = (f >= lo) & (f < hi)
        return power[m][:, idx].sum(axis=0)
    rms = np.array([np.sqrt(np.mean(ym[max(0, int((t - .02) * sr)):min(len(ym), int((t + .02) * sr))] ** 2)) for t in curve_t])
    low_p = band_power(40, 160); mid_p = band_power(300, 3500); high_p = band_power(4000, 12000)
    def norm01(x, lo_pct=2, hi_pct=99):
        x = np.asarray(x, dtype=float); lo, hi = np.percentile(x, lo_pct), np.percentile(x, hi_pct)
        return np.clip((x - lo) / (hi - lo + 1e-12), 0, 1)
    rms_n = norm01(rms); low_n = norm01(low_p); mid_n = norm01(mid_p); high_n = norm01(high_p)
    combined = 0.45 * rms_n + 0.20 * low_n + 0.20 * mid_n + 0.15 * high_n
    combined = norm01(combined, 0, 100)
    return {
        'times': [r3(t) for t in curve_t],
        'rms': [r3(v) for v in rms_n], 'low': [r3(v) for v in low_n], 'mid': [r3(v) for v in mid_n],
        'high': [r3(v) for v in high_n], 'combined': [r3(v) for v in combined],
        'raw_low': [float(v) for v in low_p],
        'method': ('original mix master48k_mono.wav; 30 fps frames t=i/30, i=0..6357 (0..211.9 s); RMS 40 ms centered window; '
                   'bands from 4096-pt STFT (40-160 Hz low, 300-3500 Hz mid, 4000-12000 Hz high); each channel robust min-max '
                   'normalized over the FULL SONG with 2nd-99th percentile clip; combined=0.45*rms+0.20*low+0.20*mid+0.15*high, renormalized.'),
    }, curve_t

def analyze_drums(drums_path, old_tl, fallback_mix=None):
    acc_old = old_tl['accents']
    acc_old = [a for a in acc_old if a.get('kind') in ('kick', 'snare', 'hat')]
    if drums_path and Path(drums_path).exists():
        y, sr = sf.read(str(drums_path), dtype='float32')
        if y.ndim > 1: y = y.mean(axis=1)
        source = 'htdemucs drums stem (60.000-211.907 s)'
        t_off = 60.0
    else:
        y, sr = sf.read(str(fallback_mix), dtype='float32')
        if y.ndim > 1: y = y.mean(axis=1)
        source = 'FALLBACK: original mix (no drums stem)'
        t_off = 0.0
    low = band_env(y, sr, 35, 130, 2.0)
    midhi = band_env(y, sr, 1200, 5000, 2.0)
    high = band_env(y, sr, 7000, 15000, 1.5)
    def at(e, t):
        i = int(np.clip(round((t - t_off) * sr), 0, len(e) - 1)); return float(e[i])
    def peak(e, t, wl=.03, wr=.07):
        a = int(max(0, (t - t_off - wl) * sr)); z = int(min(len(e), (t - t_off + wr) * sr))
        if z <= a: return t, 0.0
        i = a + int(np.argmax(e[a:z])); return i / sr + t_off, float(e[i])
    ks = list(range(130, NB))
    kick = []; snare = []; hat = []
    raw = {'kick': [], 'midhi': [], 'high': []}
    for k in ks:
        b = OFFSET + k * PERIOD
        tk, vk = peak(low, b, wl=.07, wr=.08)
        raw['kick'].append((k, tk, vk)); raw['midhi'].append((k, *peak(midhi, b))); raw['high'].append((k, *peak(high, b)))
    # adaptive thresholds from distributions
    kvals = np.array([v for _, _, v in raw['kick']])
    mvals = np.array([v for _, _, v in raw['midhi']])
    hvals = np.array([v for _, _, v in raw['high']])
    p95k = np.percentile(kvals, 95); p95m = np.percentile(mvals, 95); p95h = np.percentile(hvals, 95)
    kthr = 0.28 * p95k
    print('drums source:', source, 'kick p50/p95/max', np.round([np.median(kvals), p95k, kvals.max()], 3),
          'midhi p95/max', np.round([p95m, mvals.max()], 3), 'high p95/max', np.round([p95h, hvals.max()], 3), flush=True)
    kmax = kvals.max() if kvals.max() > 0 else 1.0
    for k, t, v in raw['kick']:
        b = OFFSET + k * PERIOD
        if v >= kthr and abs(t - b) <= 0.06:
            kick.append({'t': r3(t), 'strength': round(float(0.62 + 0.36 * min(1.0, v / kmax)), 3), 'k': k, 's': round(float(0.62 + 0.36 * min(1.0, v / kmax)), 3)})
    # snare/clap: backbeat odd beats (2/4) with midhi over threshold; strong even-beat fills
    mthr_odd = 0.30 * p95m; mthr_even = 0.62 * p95m
    for k, t, v in raw['midhi']:
        if (k % 2 == 1 and v >= mthr_odd) or (k % 2 == 0 and v >= mthr_even):
            s = round(float(0.35 + 0.65 * min(1.0, v / p95m)), 3)
            snare.append({'t': r3(t), 'strength': s, 'k': k, 's': s})
    hthr = 0.70 * p95h
    for k, t, v in raw['high']:
        if v >= hthr:
            s = round(float(0.35 + 0.65 * min(1.0, v / p95h)), 3)
            hat.append({'t': r3(t), 'strength': s, 'k': k, 's': s})
    # residuals vs grid
    def resid(evs):
        if not evs: return {'n': 0}
        r = np.array([(e['t'] - (OFFSET + e['k'] * PERIOD)) * 1000 for e in evs])
        return {'n': len(evs), 'mean_ms': r3(r.mean()), 'std_ms': r3(r.std()), 'max_abs_ms': r3(np.abs(r).max()),
                'p95_abs_ms': r3(np.percentile(np.abs(r), 95))}
    old_k = [a for a in acc_old if a.get('kind') == 'kick']
    old_s = [a for a in acc_old if a.get('kind') == 'snare']
    old_h = [a for a in acc_old if a.get('kind') == 'hat']
    new_acc = []
    for e in kick: new_acc.append({'t': e['t'], 's': e['strength'], 'k': 'kick', 'kind': 'kick', 'strength': e['strength'], 'beat_index': e['k'], 'note': 'low-band (35-130 Hz) kick envelope peak'})
    for e in snare: new_acc.append({'t': e['t'], 's': e['strength'], 'k': 'snare', 'kind': 'snare', 'strength': e['strength'], 'beat_index': e['k'], 'note': 'clap/snare-band (1.2-5 kHz) peak; odd beats = backbeat 2/4, even = fill'})
    for e in hat: new_acc.append({'t': e['t'], 's': e['strength'], 'k': 'hat', 'kind': 'hat', 'strength': e['strength'], 'beat_index': e['k'], 'note': 'accent hat (7-15 kHz peak)'})
    allacc = [dict(a) for a in acc_old] + new_acc
    allacc.sort(key=lambda a: a['t'])
    stats = {
        'source': source, 'thresholds': {'kick': r3(kthr), 'snare_odd': r3(mthr_odd), 'snare_even': r3(mthr_even), 'hat': r3(hthr)},
        'kick_60plus': resid(kick), 'snare_60plus': resid(snare), 'hat_60plus': resid(hat),
        'kick_0_60_old': {'n': len(old_k), 'std_ms': r3(np.std([(e['t'] - (OFFSET + e.get('beat_index', 0) * PERIOD)) * 1000 for e in old_k])), 'mean_ms': r3(np.mean([(e['t'] - (OFFSET + e.get('beat_index', 0) * PERIOD)) * 1000 for e in old_k]))},
        'raw_60plus': {'kick': raw['kick'], 'midhi': raw['midhi'], 'high': raw['high']},
    }
    return allacc, stats

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--mix', default=str(ROOT / 'master48k_mono.wav'))
    ap.add_argument('--drums', default=str(ROOT / 'stems' / 'htdemucs' / 'drums.wav'))
    ap.add_argument('--old-timeline', default=str(ROOT.parent / 'timeline.json'))
    ap.add_argument('--out', default=str(ROOT / 'beats_energy.json'))
    args = ap.parse_args()
    old_tl = json.loads(Path(args.old_timeline).read_text(encoding='utf-8'))
    print('energy...', flush=True)
    energy, curve_t = energy_curve(args.mix)
    print('drums...', flush=True)
    accents, stats = analyze_drums(args.drums, old_tl, fallback_mix=args.mix)
    beats = [r3(OFFSET + k * PERIOD) for k in range(NB)]
    downbeats = [r3(OFFSET + k * PERIOD) for k in range(0, NB, 4)]
    beats_old = old_tl['beats']
    # sanity: old beats match grid
    max_diff = max(abs(a - b) for a, b in zip(beats_old, beats[:len(beats_old)]))
    out = {
        'bpm': 130.0, 'beat_period': PERIOD, 'beat_offset': OFFSET, 'time_signature': '4/4',
        'beats': beats, 'downbeats': downbeats, 'beat_count': NB,
        'old_beats_max_diff': round(float(max_diff), 6), 'thresholds': stats['thresholds'],
        'accents': accents, 'drum_stats': stats,
        'energy': energy,
    }
    Path(args.out).write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8')
    # summary print
    k60 = stats['kick_60plus']; s60 = stats['snare_60plus']; h60 = stats['hat_60plus']
    print('beats', len(beats), 'downbeats', len(downbeats), 'accents', len(accents), 'k60', k60, 's60', s60, 'h60', h60)

if __name__ == '__main__':
    main()

