"""Fine features of the ORIGINAL MIX (48k mono) for acoustic onset checks at 2.5 ms hop."""
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import stft

ROOT = Path(__file__).resolve().parent
SR = 48000; HOP = 120; WIN = 1024; NFFT = 2048

def mel_filterbank(sr, n_fft, n_mels=40, fmin=80.0, fmax=12000.0):
    def hz2mel(f): return 2595 * np.log10(1 + f / 700.0)
    def mel2hz(m): return 700 * (10 ** (m / 2595.0) - 1)
    mels = np.linspace(hz2mel(fmin), hz2mel(fmax), n_mels + 2); hz = mel2hz(mels)
    freqs = np.linspace(0, sr / 2, n_fft // 2 + 1); fb = np.zeros((n_mels, len(freqs)))
    for i in range(n_mels):
        lo, ce, hi = hz[i], hz[i + 1], hz[i + 2]
        fb[i] = np.maximum(0, np.minimum((freqs - lo) / (ce - lo + 1e-12), (hi - freqs) / (hi - ce + 1e-12)))
    return fb

def main():
    y, sr = sf.read(str(ROOT / 'master48k_mono.wav'), dtype='float32')
    f, t, Z = stft(y, fs=sr, nperseg=WIN, noverlap=WIN - HOP, nfft=NFFT, boundary='zeros', padded=True)
    P = np.abs(Z) ** 2
    def band(lo, hi):
        m = (f >= lo) & (f < hi); return P[m].sum(axis=0)
    def db(x): return 10 * np.log10(np.maximum(x, 1e-12))
    def smooth(x, ms):
        k = max(1, int(ms / 2.5)); return np.convolve(x, np.ones(k) / k, mode='same')
    lo = db(band(35, 130)); mid = db(band(300, 3500)); hi = db(band(3500, 12000)); v = db(band(300, 5000))
    fb = mel_filterbank(sr, NFFT, 40, 80, 12000); mel = np.log10(np.maximum(fb @ P, 1e-12))
    flux = np.concatenate([[0.0], np.maximum(0, np.diff(mel, axis=1)).mean(axis=0)])
    np.savez_compressed(ROOT / 'mix_feats.npz', t=t, lo=lo.astype(np.float32), mid=mid.astype(np.float32), hi=hi.astype(np.float32),
                        v=v.astype(np.float32), hi_s=smooth(hi, 10).astype(np.float32), mid_s=smooth(mid, 10).astype(np.float32),
                        flux=flux.astype(np.float32), flux_s=smooth(flux, 10).astype(np.float32))
    print('mix feats', len(t), 'frames, hop 2.5ms, saved')

if __name__ == '__main__':
    main()
