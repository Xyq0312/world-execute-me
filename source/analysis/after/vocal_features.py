"""Build combined full-song vocal stem + fine vocal onset features.

combined vocals: old ft stem for 0-60 s (work/analysis/vocals48k.wav, 65 s) + new htdemucs
after60 stem for 60-211.9067 s.  Outputs: vocals_full48k.wav, vocals_full16k.wav, vocal_feats.npz.

Features at 2.5 ms hop (48 kHz): RMS in vocal band 200-5000 Hz (dB), band energies
70-300 / 300-3500 / 3500-12000, high-band flux, 40-band log-mel superflux, 20 ms RMS dB.
"""
import json, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, stft

ROOT = Path(__file__).resolve().parent
OLD_VOC = ROOT.parent / 'vocals48k.wav'
NEW_VOC = ROOT / 'stems' / 'htdemucs' / 'vocals.wav'
SR = 48000
HOP = 120          # 2.5 ms
WIN = 1024
NFFT = 2048
T0 = 60.0


def read_mono(path, sr_target=SR):
    y, sr = sf.read(str(path), dtype='float32')
    if y.ndim > 1:
        y = y.mean(axis=1)
    if sr != sr_target:
        from math import gcd
        g = gcd(int(sr), int(sr_target))
        y = resample_poly(y, sr_target // g, sr // g).astype(np.float32)
    return y


def mel_filterbank(sr, n_fft, n_mels=40, fmin=80.0, fmax=12000.0):
    def hz2mel(f): return 2595 * np.log10(1 + f / 700.0)
    def mel2hz(m): return 700 * (10 ** (m / 2595.0) - 1)
    mels = np.linspace(hz2mel(fmin), hz2mel(fmax), n_mels + 2)
    hz = mel2hz(mels)
    freqs = np.linspace(0, sr / 2, n_fft // 2 + 1)
    fb = np.zeros((n_mels, len(freqs)))
    for i in range(n_mels):
        lo, ce, hi = hz[i], hz[i + 1], hz[i + 2]
        up = (freqs - lo) / (ce - lo + 1e-12)
        dn = (hi - freqs) / (hi - ce + 1e-12)
        fb[i] = np.maximum(0, np.minimum(up, dn))
    return fb


def main():
    old = read_mono(OLD_VOC)
    print('old vocals', len(old) / SR, 's', flush=True)
    if NEW_VOC.exists():
        new = read_mono(NEW_VOC)
        print('new vocals', len(new) / SR, 's', flush=True)
        n65 = len(old)                      # old ft stem covers 0-65.0 s
        skip = int(round((n65 / SR - T0) * SR))  # skip its first 5 s (60-65) in the new stem
        y = np.concatenate([old[:n65], new[skip:]])
        src = '0-65: old htdemucs_ft vocal stem; 65-end: htdemucs (single) vocal stem on master_after60.wav'
    else:
        # fallback: old vocals to 65s + full mix after 65s (not a vocal stem!)
        mix = read_mono(ROOT / 'master48k_mono.wav')
        n65 = len(old)
        y = np.concatenate([old[:n65], mix[n65:]])
        src = 'FALLBACK: old ft vocal stem 0-65s + original mix 65-end (no new vocal stem)'
    print('combined', len(y) / SR, 's;', src, flush=True)
    sf.write(str(ROOT / 'vocals_full48k.wav'), y, SR, subtype='PCM_24')
    y16 = resample_poly(y, 16000, SR).astype(np.float32)
    sf.write(str(ROOT / 'vocals_full16k.wav'), y16, 16000, subtype='PCM_16')
    # features on 48k
    f, t, Z = stft(y, fs=SR, nperseg=WIN, noverlap=WIN - HOP, nfft=NFFT, boundary='zeros', padded=True)
    P = np.abs(Z) ** 2
    def band(lo, hi):
        m = (f >= lo) & (f < hi)
        return P[m].sum(axis=0)
    e_voc = band(200, 5000)
    db = 10 * np.log10(np.maximum(e_voc, 1e-12)); db -= db.max()
    lo = 10 * np.log10(np.maximum(band(70, 300), 1e-12)); lo -= lo.max()
    mid = 10 * np.log10(np.maximum(band(300, 3500), 1e-12)); mid -= mid.max()
    hi = 10 * np.log10(np.maximum(band(3500, 12000), 1e-12)); hi -= hi.max()
    fb = mel_filterbank(SR, NFFT, 40, 80, 12000)
    mel = np.log10(np.maximum(fb @ P, 1e-12))
    flux = np.maximum(0, np.diff(mel, axis=1)).mean(axis=0)
    flux = np.concatenate([[0.0], flux])
    # smoothed dB envelopes
    def smooth(x, ms):
        k = max(1, int(ms / 2.5))
        return np.convolve(x, np.ones(k) / k, mode='same')
    np.savez_compressed(ROOT / 'vocal_feats.npz', t=t, db=db.astype(np.float32), db20=smooth(db, 20).astype(np.float32),
                        db40=smooth(db, 40).astype(np.float32), lo=lo.astype(np.float32), mid=mid.astype(np.float32),
                        hi=hi.astype(np.float32), hi_s=smooth(hi, 10).astype(np.float32),
                        flux=flux.astype(np.float32), flux_s=smooth(flux, 10).astype(np.float32))
    print('features', len(t), 'frames, hop 2.5ms, saved. source:', src, flush=True)
    (ROOT / 'vocals_full.source.txt').write_text(src + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()

