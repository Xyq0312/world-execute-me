"""Build timeline_after.json + cues_after.json from:
 - old timeline.json (0-60 locked)
 - cues.js display-line structure (L01-L25 + 98 sub-lines after; unique ids L26..L123)
 - Wav2Vec2 base+large CTC block alignment on vocal stem (word times)
 - acoustic onset refinement from the vocal stem energy envelope (overrides below)
 - full-song energy curve, beat grid, drum accents (beats_energy.json)
"""
import json
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent
ANA = ROOT.parent
OLD = json.loads((ANA / 'timeline.json').read_text(encoding='utf-8'))
PRIOR = json.loads((ROOT / 'lrc_prior_from_cues.json').read_text(encoding='utf-8'))
BASE = json.loads((ROOT / 'forced_align_blocks_base.json').read_text(encoding='utf-8'))
LARGE = json.loads((ROOT / 'forced_align_blocks_large.json').read_text(encoding='utf-8'))
BE = json.loads((ROOT / 'beats_energy.json').read_text(encoding='utf-8'))
VF = np.load(ROOT / 'vocal_feats.npz'); T = VF['t']; DB = VF['db20']; DB40 = VF['db40']; HI = VF['hi_s']

def r3(x): return round(float(x), 3)
def idx(t): return int(np.clip(round(t / 0.0025), 0, len(T) - 1))
def db_at(t): return float(DB[idx(t)])

# ---------------- sentence word lists (display form) ----------------
SENT_WORDS = {
 'L26': "If I can give you all the STIMULATIONS".split(),
 'L27': "Then I can".split(),
 'L28': "Then I can be your only SATISFACTION".split(),
 'L29': "If I can make you happy".split(),
 'L30': "I will run the EXECUTION".split(),
 'L31': "Though we are trapped".split(),
 'L32': "In this strange strange SIMULATION".split(),
 'L33': "If I'm an eggplant".split(),
 'L34': "Then I will give you my NUTRIENTS".split(),
 'L35': "If I'm a tomato".split(),
 'L36': "Then I will give you ANTIOXIDANTS".split(),
 'L37': "If I'm a tabby cat".split(),
 'L38': "Then I will purr for your ENJOYMENT".split(),
 'L39': "If I'm the only god".split(),
 'L40': "Then you're the proof of my EXISTENCE".split(),
 'L41': "Switch my gender".split(),
 'L42': "To F to M".split(),
 'L43': "And then do whatever".split(),
 'L44': "From AM to PM".split(),
 'L45': "Oh my switch role".split(),
 'L46': "To S to M".split(),
 'L47': "So we can enter".split(),
 'L48': "The trance, the trance".split(),
 'L49': "If I can".split(),
 'L50': "If I can feel your VIBRATIONS".split(),
 'L51': "Then I can".split(),
 'L52': "Then I can finally be COMPLETION".split(),
 'L53': "Though you have left".split(),
 'L54': "You have left".split(), 'L55': "You have left".split(), 'L56': "You have left".split(), 'L57': "You have left".split(),
 'L58': "You have left me in ISOLATION".split(),
 'L59': "If I can".split(),
 'L60': "If I can erase all the pointless FRAGMENTS".split(),
 'L61': "Then maybe".split(),
 'L62': "Then maybe you won't leave me so DISHEARTENED".split(),
 'L63': "Challenging your God".split(),
 'L64': "You have made some ILLEGAL ARGUMENTS".split(),
 'L65': ["EXECUTION"] * 12,
 'L66': "EIN DOS TROIS NE FEM LIU EXECUTION".split(),
 'L67': "If I can If I can give them all the EXECUTION".split(),
 'L68': "Then I can Then I can be your only EXECUTION".split(),
 'L69': "If I can have you back".split(),
 'L70': "I will run the EXECUTION".split(),
 'L71': "Though we are trapped".split(),
 'L72': "We are trapped ah".split(),
 'L73': "I've studied I've studied how to properly LO-O-OVE".split(),
 'L74': "Question me Question me I can answer all LO-O-OVE".split(),
 'L75': "I know the algebraic expression of LO-O-OVE".split(),
 'L76': "Though you are free".split(),
 'L77': "I am trapped".split(),
 'L78': "Trapped in LO-O-OVE".split(),
 'L79': "EXECUTION".split(),
}

# final word starts: acoustic-refined overrides (see ALIGN_AFTER.md). Sentences not listed use large-CTC starts.
OV = {
 'L26': [60.33, 60.77, 60.95, 61.21, 61.42, 61.62, 61.76, 61.86],
 'L27': [63.05, 63.40, 63.58],
 'L28': [63.76, 63.94, 64.06, 64.34, 64.50, 64.72, 65.78],
 'L29': [66.42, 66.89, 67.41, 67.71, 67.95, 68.15],
 'L30': [68.68, 68.85, 69.11, 69.35, 69.65],
 'L31': [70.42, 70.95, 71.22, 71.38],
 'L32': [71.94, 72.10, 72.32, 72.78, 73.18],
 'L34': [75.72, 76.11, 76.23, 76.47, 76.73, 76.93, 77.13],
 'L36': [79.43, 79.80, 79.94, 80.18, 80.42, 80.68],
 'L37': [81.60, 82.04, 82.38, 82.48, 82.80],
 'L38': [83.03, 83.50, 83.64, 83.84, 84.08, 84.34, 84.58],
 'L40': [86.76, 87.07, 87.33, 87.51, 87.87, 88.05, 88.35],
 'L41': [88.86, 89.40, 89.82],
 'L42': [90.45, 90.72, 91.46, 91.74],
 'L44': [94.10, 94.66, 95.14, 95.38],
 'L45': [95.72, 95.91, 96.20, 97.25],
 'L46': [97.93, 98.65, 98.85, 99.28],
 'L47': [99.45, 100.01, 100.45, 100.97],
 'L49': [103.68, 104.03, 104.20],
 'L50': [104.39, 105.12, 105.28, 105.52, 105.90, 106.06],
 'L51': [107.41, 107.93, 108.07],
 'L53': [111.07, 111.57, 111.77, 112.03],
 'L54': [112.49, 112.69, 112.97],
 'L55': [113.43, 113.59, 113.93],
 'L56': [114.36, 114.53, 114.83],
 'L57': [115.26, 115.46, 115.76],
 'L58': [116.20, 116.40, 116.76, 117.14, 117.36, 117.64],
 'L59': [118.56, 119.00, 119.16],
 'L60': [119.50, 119.92, 120.08, 120.42, 120.86, 120.96, 121.20, 121.66],
 'L61': [122.20, 122.65],
 'L62': [123.11, 123.55, 124.05, 124.25, 124.49, 124.71, 124.89, 125.15],
 'L63': [125.89, 127.27, 127.73],
 'L64': [129.08, 129.33, 129.62, 130.50, 131.50, 132.64],
 'L65': [147.66, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23],
 'L66': [159.08, 159.58, 159.98, 160.42, 160.90, 161.22, 161.82],
 'L67': [162.80, 163.30, 163.46, 163.78, 164.21, 164.36, 164.62, 164.82, 165.16, 165.30, 165.61],
 'L68': [166.20, 167.00, 167.12, 167.40, 167.68, 167.78, 168.04, 168.30, 168.88, 169.32],
 'L69': [170.25, 170.66, 170.84, 171.08, 171.54, 171.77],
 'L70': [172.03, 172.26, 172.49, 172.71, 173.00],
 'L71': [173.89, 174.28, 174.46, 174.75],
 'L72': [175.28, 175.55, 175.68, 176.75],
 'L73': [177.50, 177.94, 178.60, 178.90, 179.37, 179.62, 179.83, 180.08],
 'L74': [181.15, 181.93, 182.17, 182.87, 183.11, 183.31, 183.65, 184.07, 184.23],
 'L75': [185.21, 185.37, 185.61, 185.93, 186.91, 187.79, 187.90],
 'L76': [188.59, 189.07, 189.42, 189.54],
 'L77': [190.10, 190.28, 190.49],
 'L78': [190.94, 191.44, 191.62],
 'L79': [206.00],
}
# sentence-final word ends
SENT_END = {
 'L26': 63.04, 'L27': 63.72, 'L28': 66.40, 'L29': 68.52, 'L30': 70.38, 'L31': 71.90, 'L32': 74.10,
 'L33': 75.70, 'L34': 77.88, 'L35': 79.26, 'L36': 81.56, 'L37': 83.02, 'L38': 85.20, 'L39': 86.76, 'L40': 88.86,
 'L41': 90.24, 'L42': 92.16, 'L43': 93.92, 'L44': 95.68, 'L45': 97.60, 'L46': 99.42, 'L47': 101.34, 'L48': 103.36,
 'L49': 104.36, 'L50': 107.36, 'L51': 108.30, 'L52': 110.97, 'L53': 112.31, 'L54': 113.23, 'L55': 114.19, 'L56': 115.14, 'L57': 116.04, 'L58': 118.34,
 'L59': 119.30, 'L60': 122.14, 'L61': 122.98, 'L62': 125.84, 'L63': 128.58, 'L64': 133.56,
 'L65': 159.04, 'L66': 162.76, 'L67': 166.15, 'L68': 170.12, 'L69': 172.04, 'L70': 173.78, 'L71': 175.22, 'L72': 177.22,
 'L73': 181.02, 'L74': 185.10, 'L75': 188.50, 'L76': 189.95, 'L77': 190.88, 'L78': 192.50, 'L79': 207.12,
}

# display lines after L25: (sentence, first_word, last_word)
DISP = [
 ('L26',0,2),('L26',3,6),('L26',5,6),('L26',7,7),
 ('L27',0,2),('L28',0,5),('L28',6,6),('L29',0,5),('L30',0,3),('L30',4,4),
 ('L31',0,3),('L32',0,3),('L32',4,4),
 ('L33',0,3),('L34',0,5),('L34',6,6),('L35',0,3),('L36',0,4),('L36',5,5),('L37',0,4),('L38',0,5),('L38',6,6),('L39',0,4),('L40',0,5),('L40',6,6),
 ('L41',0,2),('L42',0,3),('L43',0,3),('L44',0,3),('L45',0,3),('L46',0,3),('L47',0,3),('L48',0,3),
 ('L49',0,2),('L50',0,4),('L50',5,5),('L51',0,2),('L52',0,4),('L52',5,5),
 ('L53',0,3),('L54',0,2),('L55',0,2),('L56',0,2),('L57',0,2),('L58',0,4),('L58',5,5),
 ('L59',0,2),('L60',0,6),('L60',7,7),('L61',0,1),('L62',0,6),('L62',7,7),('L63',0,2),('L64',0,3),('L64',4,5),
 ('L65',0,0),('L65',1,1),('L65',2,2),('L65',3,3),('L65',4,4),('L65',5,5),('L65',6,6),('L65',7,7),('L65',8,8),('L65',9,9),('L65',10,10),('L65',11,11),
 ('L66',0,0),('L66',1,1),('L66',2,2),('L66',3,3),('L66',4,4),('L66',5,5),('L66',6,6),
 ('L67',0,2),('L67',3,9),('L67',10,10),('L68',0,2),('L68',3,8),('L68',9,9),
 ('L69',0,5),('L70',0,3),('L70',4,4),('L71',0,3),('L72',0,3),
 ('L73',0,1),('L73',2,6),('L73',7,7),('L74',0,1),('L74',2,7),('L74',8,8),('L75',0,5),('L75',6,6),('L76',0,3),('L77',0,2),('L78',0,1),('L78',2,2),('L79',0,0),
]
assert len(DISP) == 98, len(DISP)

# display text fixes (capitalisation / punctuation as in cues.js display lines)
DISP_TEXT = {
 69: "You have left", 70: "You have left", 71: "You have left", 72: "You have left", 73: "You have left me in",
 40: "Switch my gender", 41: "To F to M", 42: "And then do whatever", 43: "From AM to PM", 44: "Oh my switch role", 45: "To S to M",
 46: "So we can enter", 47: "The trance, the trance", 48: "If I can", 49: "If I can erase all the pointless", 50: "FRAGMENTS",
}

def flat(doc):
    out = {}
    for blk in doc['blocks']:
        for pl in blk['lines']:
            out[pl['line_id']] = pl['words']
    return out
B = flat(BASE); L = flat(LARGE)

# ---- build sentence word starts/ends ----
sent_ws = {}; sent_we = {}
for sid, words in SENT_WORDS.items():
    if sid in OV:
        starts = list(OV[sid])
        assert len(starts) == len(words), (sid, len(starts), len(words))
    else:
        lw = L[sid]
        assert len(lw) == len(words), (sid, len(lw), len(words))
        starts = [w['start'] for w in lw]
    ends = [starts[i + 1] for i in range(len(starts) - 1)] + [SENT_END[sid]]
    # keep monotonic
    for i in range(len(starts)):
        if ends[i] <= starts[i]: ends[i] = r3(starts[i] + 0.06)
    sent_ws[sid] = [r3(s) for s in starts]; sent_we[sid] = [r3(e) for e in ends]

# ---- display lines ----
lines = []
for o in OLD['lyrics']:
    o2 = json.loads(json.dumps(o)); o2['source'] = 'locked_0_60'; lines.append(o2)

def is_upper(w):
    core = ''.join(ch for ch in w if ch.isalpha())
    return len(core) > 0 and core == core.upper()

LINE_CONF = {}
for k in range(26, 80):
    LINE_CONF[f'L{k}'] = 0.80
for k in list(range(26, 33)): LINE_CONF[f'L{k}'] = 0.78
LINE_CONF.update({'L26': .86, 'L27': .68, 'L28': .66, 'L29': .62, 'L30': .80, 'L31': .74, 'L32': .82,
                  'L33': .86, 'L34': .85, 'L35': .86, 'L36': .85, 'L37': .82, 'L38': .86, 'L39': .86, 'L40': .86,
                  'L41': .82, 'L42': .72, 'L43': .82, 'L44': .80, 'L45': .68, 'L46': .78, 'L47': .82, 'L48': .84,
                  'L49': .68, 'L50': .74, 'L51': .70, 'L52': .78, 'L53': .82, 'L54': .80, 'L55': .80, 'L56': .80, 'L57': .80, 'L58': .82,
                  'L59': .78, 'L60': .82, 'L61': .80, 'L62': .74, 'L63': .72, 'L64': .72,
                  'L65': .86, 'L66': .70, 'L67': .72, 'L68': .68, 'L69': .80, 'L70': .76, 'L71': .72, 'L72': .72,
                  'L73': .74, 'L74': .74, 'L75': .74, 'L76': .74, 'L77': .72, 'L78': .72, 'L79': .88})

# map (sid, word index) -> start
word_start = {}
for sid in SENT_WORDS:
    for wi, s in enumerate(sent_ws[sid]):
        word_start[(sid, wi)] = s

nxt_id = 26
for di, (sid, a, b) in enumerate(DISP):
    words_disp = SENT_WORDS[sid][a:b + 1]
    # display text: use original sentence display text slice where possible
    if di == 0: txt = "If I can"
    elif (sid, a) == ('L26', 3): txt = "I can give you"
    elif (sid, a) == ('L29', 0): txt = "If I can make you happy"
    elif (sid, a) == ('L45', 0): txt = "Oh my switch role"
    elif (sid, a) == ('L48', 0): txt = "The trance, the trance"
    elif (sid, a) == ('L64', 4): txt = "ILLEGAL ARGUMENTS"
    elif (sid, a) == ('L73', 2): txt = "I've studied how to properly"
    elif (sid, a) == ('L74', 2): txt = "Question me I can answer all"
    else:
        txt = ' '.join(words_disp)
    # reconstruct capitalisation for display
    if (sid, a) == ('L53', 0): txt = "Though you have left"
    if sid in ('L54', 'L55', 'L56', 'L57'): txt = "You have left"
    if (sid, a) == ('L58', 0): txt = "You have left me in"
    if (sid, a) == ('L73', 0): txt = "I've studied"
    if (sid, a) == ('L74', 0): txt = "Question me"
    if (sid, a) == ('L75', 0): txt = "I know the algebraic expression of"
    if (sid, a) == ('L78', 0): txt = "Trapped in"
    if (sid, a) == ('L78', 3): txt = "LO-O-OVE"
    words = []
    for wi in range(a, b + 1):
        w = words_disp[wi - a]
        if w == 'im': w = "I'm"
        words.append({'text': w, 'start': sent_ws[sid][wi], 'end': sent_we[sid][wi], 'emphasis': is_upper(w) or w == 'LO-O-OVE'})
    # word display text fixes
    for w in words:
        if w['text'] == 'IM': w['text'] = "I'm"
        if w['text'] == 'YOURE': w['text'] = "you're"
        if w['text'] == 'WONT': w['text'] = "won't"
        if w['text'] == 'IVE': w['text'] = "I've"
    start = words[0]['start']; end = words[-1]['end']
    # end: tile to next display line start when gap small
    if di + 1 < len(DISP):
        nsid, na, nb = DISP[di + 1]
        nxt_start = sent_ws[nsid][na]
        if nxt_start - end <= 0.5:
            end = nxt_start
        else:
            end = r3(min(nxt_start, end + 0.06))
    else:
        end = r3(min(211.9, end + 0.02))
    kw = []
    for w in words:
        if w['emphasis']:
            kw.append({'text': w['text'], 'start': w['start'], 'end': w['end'], 'confidence': LINE_CONF[sid], 'emphasis': True})
    if not kw:
        w0 = words[0]
        kw.append({'text': w0['text'], 'start': w0['start'], 'end': w0['end'], 'confidence': LINE_CONF[sid], 'emphasis': False})
    cons_lead = words[0]['text'][0].lower() in 'sftpkch' if words else False
    note = ''
    if sid == 'L27': note = 'Acoustic override vs CTC: fricative onset 63.04-63.06, vowel 63.12; Whisper 62.92 (early boundary), CTC base 63.08 / large 63.16; I=63.40, can=63.58 (energy+dips).'
    if sid == 'L28': note = 'Acoustic override: new phrase onset 63.76 (hi fricative, valley 63.72); CTC base/large start 64.03 (late). SATISFACTION starts at sibilant 65.76-65.84 (hi -3.5 dB), CTC 65.83-65.87; inner words approximate (fast passage), +-0.1-0.2 s. LRC "SATISFACTION 64.84" is ~0.9 s early.'
    if sid == 'L29': note = 'If onset 66.42 (energy dip 66.42-66.46 then rise; hi burst 66.48-66.54); CTC 66.89 = vowel after held "If"; Whisper "But surely, I can make you happy" 66.18. Alt hypothesis "If I can, I can make you happy" scored slightly higher in a CTC probe (0.379 vs 0.338) - residual risk; text kept official.'
    if sid == 'L30': note = 'I=68.68 (energy onset after valley 68.64), will=68.85, run=69.11, the=69.35 (large; base 69.57), EXECUTION=69.65 (sibilant /ks/ 69.68-69.80, vowel 69.80; CTC large 69.63; Whisper 69.30 early).'
    if sid == 'L31': note = 'Though onset 70.42 (energy 70.40-70.52; CTC 70.50-70.53; Whisper 70.24 early); TRAPPED ends 71.86.'
    if sid == 'L32': note = 'IN 71.94, THIS 72.10, STRANGE 72.32, STRANGE 72.78 (CTC base/large; Whisper 72.56), SIMULATION 73.18 (sibilant/energy; CTC 73.20-73.24; LRC 72.55 is ~0.65 s early).'
    if sid == 'L34': note = 'Then onset 75.72 (fricative 75.74, valley 75.70; CTC 75.77); NUTRIENTS 77.13 (CTC 77.17; LRC 77.08).'
    if sid == 'L36': note = 'Then onset 79.43 (valley 79.41, fricative 79.45; CTC 79.46); ANTIOXIDANTS 80.68 (CTC; LRC 80.27 early by 0.4 s).'
    if sid == 'L37': note = 'If onset 81.60 (after ANTIOXIDANTS sibilant 81.51-81.55; CTC 81.64; LRC/Whisper 81.32/81.38 are on the previous word tail).'
    if sid == 'L38': note = 'Then onset 83.03 (fricative 83.04-83.08, vowel 83.16; CTC 83.14-83.16; LRC 82.93 early).'
    if sid == 'L40': note = 'Then onset 86.76 (fricative 86.77, vowel 86.89; CTC 86.85; LRC 86.40 early by 0.45 s).'
    if sid == 'L41': note = 'Switch sibilant 88.74-88.80; onset 88.86 (CTC 88.88-88.90); overlaps tail of EXISTENCE ("-ence" sibilant 88.76).'
    if sid == 'L44': note = 'From onset 94.10 (valley 94.08; CTC 94.12-94.14; LRC 93.63 is 0.5 s early; Whisper 93.92). AM 94.66, to 95.14, PM 95.38.'
    if sid == 'L45': note = 'Onset 95.72 (valley 95.68; CTC large 95.70, base 95.98); SWITCH sibilant 96.19-96.27; ROLE 97.25 (CTC large/base). Audio evidence (Whisper large "I will switch my role"; CTC probe B 0.230 vs A 0.147; dip 96.55-96.75 before a 96.79 word, dip 97.15 before 97.25) suggests the sung words may actually be "I will switch my role" (I 95.72, will 95.91, switch 96.20, my 96.79, role 97.25). Display kept official "Oh my switch role"; if using acoustic word split, role can be 96.79.',
    if sid == 'L49': note = 'If onset 103.68 (energy dip 103.59-103.67 then rise 103.67-103.71; CTC 103.78-103.80); I 104.03, can 104.20 (CTC I 104.22, can 104.38; fast).'
    if sid == 'L50': note = 'Second If onset 104.39 (sibilant/energy rise after dip 104.35; CTC 104.72 = vowel); VIBRATIONS 106.06 (strong onset 106.06; CTC base 106.06, large 106.48); Then 107.41 (CTC).'
    if sid == 'L53': note = 'Though 111.07 (energy; CTC 111.07).'
    if sid == 'L54': note = 'You 112.49 (energy onset 112.34 hi / vowel 112.50; CTC 112.49-112.41; LRC 112.03 early).'
    if sid == 'L55': note = 'You 113.43 (CTC 113.43/113.35; LRC 113.10 early); energy lobe 113.30-113.50.'
    if sid == 'L56': note = 'You 114.36 (CTC 114.36/114.27; LRC 114.16).'
    if sid == 'L57': note = 'You 115.26 (CTC 115.26/115.22; LRC 114.96).'
    if sid == 'L58': note = 'You 116.20 (CTC 116.22/116.14; LRC 116.04 is the /f/ tail of previous LEFT); ISOLATION 117.64 (CTC; hi sibilant 117.72).'
    if sid == 'L59': note = 'If 118.56 (CTC base/large; valley 118.46; LRC 118.42).'
    if sid == 'L60': note = 'If 119.50 (CTC; valley 119.11; LRC 119.22); FRAGMENTS 121.66 (CTC).'
    if sid == 'L62': note = 'Then 123.11 (CTC; valley 123.05); DISHEARTENED 125.15 (CTC; hi sibilant 124.83).'
    if sid == 'L64': note = 'You 129.08 (CTC base/large; energy probe valley 128.65/onset 128.67 - possible acoustic onset 128.70, keep CTC to avoid running ahead of the vowel); ILLEGAL 131.50 (LRC 131.5; CTC 131.52; probe 131.37); ARGUMENTS 132.64.'
    if sid == 'L65': note = '12 separate EXECUTION starts (every word measured individually). First onset 147.66 (vocal stem rises from noise 147.68, mix mid/hi rise 147.66; main vowel 147.92-148.00; CTC 148.02 = vowel, LRC 147.57 early). 2nd-12th from CTC large (=base within 0.02-0.04 s): 149.00,149.92,150.84,151.76,152.70,153.62,154.53,155.47,156.39,157.31,158.23. 12th spans 158.23-159.04.'
    if sid == 'L66': note = 'Count-to-six measured on vocal-stem energy valleys + CTC large: EIN 159.08 (energy onset 159.08 after dip 159.04-159.06; CTC 159.11; LRC 158.74 early), DOS 159.58 (CTC 159.55), TROIS 159.98 (CTC 159.97), NE 160.42 (energy 160.42; CTC 160.47), FEM 160.90 (CTC 160.89), LIU 161.22 (energy 161.22; CTC 161.39 = vowel), EXECUTION 161.82 (energy onset 161.82-161.86; CTC 161.89; ends 162.75).'
    if sid == 'L67': note = 'Text has repeated "If I can" (official: If I can / If I can give them all the EXECUTION). IF1 162.80 (energy 162.79-162.83; CTC 162.86), I 163.30, CAN 163.46, IF2 163.78, I 164.21, CAN 164.36, GIVE 164.62, THEM 164.82, ALL 165.16, THE 165.30, EXECUTION 165.61 (base/large; LRC 164.86 early).'
    if sid == 'L68': note = 'Repeated "Then I can". Base/large differ by up to 0.3 s on THEN/YOUR; base used: THEN 166.20 (large 166.48), I 167.00, CAN 167.12, THEN 167.40, I 167.68, CAN 167.78, BE 168.04, YOUR 168.30, ONLY 168.88, EXECUTION 169.32 (both; energy dip/sibilant 169.36-169.44).'
    if sid == 'L69': note = 'If 170.25 (CTC; probe valley 169.84/onset 169.92; LRC 169.92) - +-0.15 s; HAVE 171.08, YOU 171.54, BACK 171.77.'
    if sid == 'L70': note = 'I 172.03 (energy onset 172.00-172.04; CTC 172.07-172.11); EXECUTION 173.00 (CTC 172.99-173.01; /ks/ 173.08-173.12).'
    if sid == 'L71': note = 'Though 173.89 (large 173.89, LRC 173.91; base 173.57); WE 174.28, ARE 174.46, TRAPPED 174.75.'
    if sid == 'L72': note = 'WE 175.28, ARE 175.55, TRAPPED 175.68, AH 176.75 (large; base AH 177.03 but energy is loud 176.65-177.25 so large is right).'
    if sid == 'L73': note = '"I\'ve studied" is sung twice: I\'ve 177.50 (valley 177.45/onset 177.48; CTC 177.58-177.60), studied 177.94, I\'ve 178.60, studied 178.90, how 179.37, to 179.62, properly 179.83, LO-O-OVE 180.08 (energy dip 180.03-180.07 then onset 180.11; CTC 180.34-180.38 = vowel).'
    if sid == 'L74': note = '"Question me" is sung twice: Question 181.15 (CTC 181.21; probe 181.17), me 181.93, Question 182.17, me 182.87, I 183.11, can 183.31, answer 183.65, all 184.07, LO-O-OVE 184.23 (CTC large/base; LRC 184.07).'
    if sid == 'L75': note = 'I 185.21, know 185.37, the 185.61, algebraic 185.93, expression 186.91, of 187.79, LO-O-OVE 187.90 (energy onset 187.90; CTC large 187.93, base 187.73).'
    if sid == 'L76': note = 'Though 188.59 (large; base 188.57; valley 188.56); you 189.07, are 189.42, free 189.54.'
    if sid == 'L77': note = 'I 190.10, am 190.28, trapped 190.49 (CTC large 190.10/190.28/190.48).'
    if sid == 'L78': note = 'Trapped 190.94, in 191.44, LO-O-OVE 191.62 (CTC large/base); vocal ends ~192.50; instrumental gap until 206.00.'
    if sid == 'L79': note = 'FINAL EXECUTION: onset 206.00 (vocal stem 205.98 -53.5 -> 206.02 -30.7 -> 206.06 -14.4 dB; mix mid/hi rise from 206.02; CTC large 206.06, base 206.19; LRC 206.42 is 0.4 s late); ends 207.12; music fades to silence by ~207.2-207.3. NOT 206.42.'
    lines.append({
        'id': f'L{nxt_id}', 'start': r3(start), 'end': r3(end), 'text': txt, 'words': words, 'keywords': kw,
        'confidence': LINE_CONF[sid], 'consonant_lead': bool(cons_lead), 'sentence_id': sid, 'note': note or
        f'start={r3(start)} from {"acoustic override" if sid in OV else "large CTC"}; CTC base {B[sid][a]["start"]:.2f}, large {L[sid][b]["start"]:.2f} (sentence).',
        'source': 'refined_after60',
    })
    nxt_id += 1
assert len(lines) == 123, len(lines)

# verify new lines follow cues.js prior structure
prior_lines = PRIOR['lines']
assert len(prior_lines) == 123
for i in range(123):
    if i >= 25:
        assert lines[i]['id'] == f'L{i+1}'

# ---------------- key moments / cue map ----------------
IDX = {l['text']: l for l in lines}  # not used
def L(id_): return next(l for l in lines if l['id'] == id_)
# helper: start of the display line at a given global index (0-based in lines list)
def st(i): return lines[i]['start']
CUE = {
 'handoff': 60.0,
 'stim': 61.86,
 'satisfaction': 65.78,
 'happy': 66.42,
 'exeHappy': 69.65,
 'trapped': 70.42,
 'strange': 71.94,
 'sim2': 73.18,
 'forms': 74.13,
 'nutrients': 77.13,
 'tomato': 77.93,
 'antioxidants': 80.68,
 'tabby': 81.60,
 'enjoyment': 84.58,
 'god': 85.30,
 'existence': 88.35,
 'switch': 88.86,
 'gender': 88.86,
 'fToM': 90.45,
 'amPm': 94.10,
 'role': 95.72,
 'sToM': 97.93,
 'trance': 101.59,
 'vibIf': 103.68,
 'vibrations': 106.06,
 'thenCanV': 107.41,
 'completion': 110.39,
 'left': 111.07,
 'leftMe': 116.20,
 'isolation': 117.64,
 'fragIf': 118.56,
 'fragments': 121.66,
 'maybe': 122.20,
 'disheartened': 125.15,
 'challenge': 125.89,
 'madeSome': 129.08,
 'illegal': 131.50,
 'exeStart': 147.66,
 'ein': 159.08, 'dos': 159.58, 'trois': 159.98, 'ne': 160.42, 'fem': 160.90, 'liu': 161.22,
 'aftermath': 162.80,
 'exeOnly': 163.78,
 'haveBack': 170.25,
 'trapped2': 173.89,
 'trappedAh': 175.28,
 'love': 177.50,
 'loveProper': 178.60,
 'love1': 180.08,
 'question': 181.15,
 'answerAll': 182.17,
 'love2': 184.23,
 'algebraic': 185.21,
 'love3': 187.90,
 'free': 188.59,
 'iAmTrapped': 190.10,
 'trappedIn': 190.94,
 'love4': 191.62,
 'finalExe': 206.00,
 'musicEnd': 207.18,
}
# snap a few key moments to the exact rounded line starts
def _ls(txt, near):
    return min([l['start'] for l in lines if l['start'] >= 60.0 and l['text'] == txt], key=lambda x: abs(x - near))
for _k, _txt, _near in [('forms', "If I'm an eggplant", 74.13), ('tomato', "If I'm a tomato", 77.9), ('god', "If I'm the only god", 85.3),
                        ('trance', 'The trance, the trance', 101.6), ('completion', 'COMPLETION', 110.4), ('happy', 'If I can make you happy', 66.4),
                        ('satisfaction', 'SATISFACTION', 65.8), ('stim', 'STIMULATIONS', 61.86), ('vibrations', 'VIBRATIONS', 106.0),
                        ('existence', 'EXISTENCE', 88.3), ('isolation', 'ISOLATION', 117.6), ('fragments', 'FRAGMENTS', 121.7),
                        ('disheartened', 'DISHEARTENED', 125.1), ('illegal', 'ILLEGAL ARGUMENTS', 131.5), ('trapped', 'Though we are trapped', 70.4),
                        ('strange', 'In this strange strange', 71.9), ('sim2', 'SIMULATION', 73.2), ('nutrients', 'NUTRIENTS', 77.1),
                        ('antioxidants', 'ANTIOXIDANTS', 80.7), ('tabby', "If I'm a tabby cat", 81.6), ('enjoyment', 'ENJOYMENT', 84.6),
                        ('switch', 'Switch my gender', 88.86), ('fToM', 'To F to M', 90.45), ('amPm', 'From AM to PM', 94.1),
                        ('role', 'Oh my switch role', 95.72), ('sToM', 'To S to M', 97.93), ('vibIf', 'If I can', 103.68),
                        ('thenCanV', 'Then I can', 107.41), ('left', 'Though you have left', 111.07), ('leftMe', 'You have left me in', 116.2),
                        ('fragIf', 'If I can', 118.56), ('maybe', 'Then maybe', 122.2), ('challenge', 'Challenging your God', 125.9),
                        ('madeSome', 'You have made some', 129.1), ('exeStart', 'EXECUTION', 147.66), ('ein', 'EIN', 159.08), ('dos', 'DOS', 159.58),
                        ('trois', 'TROIS', 159.98), ('ne', 'NE', 160.42), ('fem', 'FEM', 160.9), ('liu', 'LIU', 161.22),
                        ('aftermath', 'If I can', 162.8), ('exeOnly', 'If I can give them all the', 163.8), ('haveBack', 'If I can have you back', 170.25),
                        ('trapped2', 'Though we are trapped', 173.89), ('trappedAh', 'We are trapped ah', 175.28), ('love', "I've studied", 177.5),
                        ('loveProper', "I've studied how to properly", 178.6), ('love1', 'LO-O-OVE', 180.1), ('question', 'Question me', 181.15),
                        ('answerAll', 'Question me I can answer all', 182.17), ('love2', 'LO-O-OVE', 184.23), ('algebraic', 'I know the algebraic expression of', 185.21),
                        ('love3', 'LO-O-OVE', 187.9), ('free', 'Though you are free', 188.59), ('iAmTrapped', 'I am trapped', 190.1),
                        ('trappedIn', 'Trapped in', 190.94), ('love4', 'LO-O-OVE', 191.62), ('finalExe', 'EXECUTION', 206.0)]:
    CUE[_k] = _ls(_txt, _near)
executions = [147.66, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23, 161.82]
lefts = [111.07, 112.49, 113.43, 114.36, 115.26, 116.20]
CUE['executions'] = executions; CUE['lefts'] = lefts

# ---------------- sections ----------------
def energy_mean(a, b, key='combined'):
    e = BE['energy'][key]; ts = e_times
    i = int(round(a * 30)); j = min(len(e), int(round(b * 30)))
    return float(np.mean(e[i:j])) if j > i else 0.0
e_times = BE['energy']['times']
SECS = [
 ('S01', '唤醒 / 创建 · Awakening & Creation', 'AWAKENING', 0.000, 15.090, '0-15: sparse vocal+synth; 0.180 first vocal, 0.320 first kick; 8 bars; drums drop at 14.17.'),
 ('S02', '器乐模拟展开 · Instrumental Simulation', 'INSTRUMENTAL SIM', 15.090, 29.861, 'DROP 15.09: bass+synth+hat enter, no lead vocal (vocal stem near noise floor); 8 bars.'),
 ('S03', '几何测量 · Geometry / Measurement', 'GEOMETRY', 29.861, 44.630, 'Vocal returns 29.88, bass out for 4 bars, bass returns 37.245; 8 bars.'),
 ('S04', '电流 / 时空 / 融合 · Current / Spacetime / Fusion', 'CURRENT', 44.630, 59.400, 'New dense high-band/synth layer at 44.63; 8 bars; pre-drop riser 58.63; kick gap at 58.94.'),
 ('S05', 'STIMULATION / SATISFACTION', 'STIMULATION', 59.400, 74.168, 'DROP 59.40 (with "If" vocal 59.39); chorus 1; 8 bars; combined energy peaks 1.0.'),
 ('S06', 'ORGANIC FORMS / INSTANCE', 'INSTANCE', 74.168, 88.938, 'Eggplant/tomato/tabby cat/only god couplets; 8 bars; low-band dips at bar 40 then returns.'),
 ('S07', 'SWITCH / TRANCE', 'SWITCH', 88.938, 103.708, 'Switch my gender / To F to M / ... / The trance, the trance; 8 bars; bass low.'),
 ('S08', 'VIBRATION / COMPLETION / ISOLATION', 'VIBRATION', 103.708, 118.477, 'Chorus 2: VIBRATIONS -> COMPLETION -> six "left" -> ISOLATION; 8 bars.'),
 ('S09', 'FRAGMENTS / DISHEARTENED / ILLEGAL ARGUMENTS', 'FRAGMENTS', 118.477, 133.247, 'FRAGMENTS couplet, DISHEARTENED, Challenging your God / ILLEGAL ARGUMENTS; 8 bars; vocal ends 133.56.'),
 ('S10', 'EXECUTION PROTOCOL · instrumental interlude', 'INTERLUDE', 133.247, 147.660, '8-bar sparse instrumental break: no vocal (vocal stem silent 133.6-147.6), low-band/drums only, mid/high low.'),
 ('S11', 'EXECUTION ×12 / COUNT TO SIX', 'EXECUTION', 147.660, 162.800, '12 EXECUTION from 147.66 (pickup before bar 80=148.02) to 158.23/159.04; EIN/DOS/TROIS/NE/FEM/LIU 159.08-161.54; 13th EXECUTION 161.82-162.75.'),
 ('S12', 'EXECUTION / ONLY EXECUTION / TRAPPED AH', 'EXECUTION', 162.800, 177.500, 'Repeated If I can / Then I can couplets; EXECUTION hits 165.61, 169.32, 173.00; "We are trapped ah" to 177.22.'),
 ('S13', 'LOVE / PROOF OF FEELING', 'LOVE', 177.500, 192.580, 'I\'ve studied / Question me / algebraic expression / Though you are free / I am trapped / Trapped in LO-O-OVE; high energy 0.56-0.64; vocal ends 192.50.'),
 ('S14', 'AFTERMATH · instrumental outro', 'AFTERMATH', 192.580, 206.000, 'Instrumental outro groove: 13.4 s NO vocal (vocal stem silent 192.6-205.9), low-band/drums only, mid ~0.02 (music only).'),
 ('S15', 'EXECUTION / END OF LINE', 'FINAL EXECUTION', 206.000, 207.180, 'Final EXECUTION onset 206.00, vocal runs to 207.12; music fades out ~207.2.'),
 ('S16', 'PROCESS TERMINATED / HOLD', 'TERMINATED', 207.180, 211.900, 'Silence / noise floor: vocal & music gone (-54 dB at 207.5, -65 dB later); trailing 4.7 s silence in the 211.907 s file.'),
]
sections = []
for sid, name, short, a, b, ev in SECS:
    sections.append({'id': sid, 'name': name, 'name_en': short, 'short': short, 'start': r3(a), 'end': r3(b),
                     'energy': r3(energy_mean(a, b, 'combined')), 'energy_peak': r3(max(BE['energy']['combined'][int(round(a*30)):max(int(round(a*30))+1, int(round(b*30)))])),
                     'rms_mean': r3(energy_mean(a, b, 'rms')), 'low_mean': r3(energy_mean(a, b, 'low')), 'mid_mean': r3(energy_mean(a, b, 'mid')), 'high_mean': r3(energy_mean(a, b, 'high')),
                     'evidence': ev})
# end of vocal / silence facts
mix = np.fromfile(ROOT / 'master48k_mono.wav', dtype=np.int16, offset=44) if False else None
# compute music end from energy: last 30fps frame with rms>0.03 before 208
rms = np.array(BE['energy']['rms']); tt = np.array(e_times)
tail = [(float(tt[i]), float(rms[i])) for i in range(len(tt)) if 206.9 <= tt[i] <= 208.2]
music_end = None
for i in range(len(tt)):
    if 206.9 <= tt[i] <= 208.2 and rms[i] < 0.03:
        music_end = float(tt[i]); break
if music_end is None: music_end = 207.3
CUE['musicEnd'] = r3(music_end)

# ---------------- accents ----------------
old_acc = OLD['accents']
new_drum = [a for a in BE['accents'] if a['t'] >= 60.0]
acc = []
for a in old_acc:
    b = dict(a); b.setdefault('s', r3(a.get('strength', 0.7))); b['k'] = a.get('kind'); acc.append(b)
for a in new_drum:
    b = dict(a); b.setdefault('s', r3(a.get('strength', 0.7))); b['k'] = a.get('kind'); acc.append(b)
# new section events
SEC_EV = [
 ('S05', 59.40, 0.94, 'drop_5', 'DROP: chorus 1 "STIMULATION / SATISFACTION"; new bright synth layer; combined energy jumps 0.37->0.60'),
 ('S06', 74.17, 0.72, 'drop_6', 'ORGANIC FORMS section; low-band drops out at 74.17 then returns; energy 0.33'),
 ('S07', 88.94, 0.70, 'drop_7', 'SWITCH / TRANCE section; energy 0.34-0.45'),
 ('S08', 103.71, 0.80, 'drop_8', 'VIBRATION / COMPLETION chorus 2; energy 0.47-0.56'),
 ('S09', 118.48, 0.72, 'drop_9', 'FRAGMENTS / DISHEARTENED; energy 0.43-0.55'),
 ('S10', 133.25, 0.58, 'break_10', 'Instrumental interlude: vocal ends 133.56; sparse low-band/drums 8 bars'),
 ('S11', 147.66, 0.84, 'drop_11', 'EXECUTION ×12 begins (pickup to bar 80 at 148.02); count to six 159.08-161.54'),
 ('S12', 162.80, 0.88, 'drop_12', 'Chorus 3: If I can / Then I can / EXECUTION; energy 0.58-0.64'),
 ('S13', 177.50, 0.82, 'drop_13', 'LOVE section; high band 0.35-0.48; energy 0.57-0.64'),
 ('S14', 192.58, 0.56, 'break_14', 'AFTERMATH: instrumental outro, no vocal 192.6-205.9, low-band only; music fades from 206.9'),
 ('S15', 206.00, 0.80, 'drop_15', 'Final EXECUTION (vocal 206.00-207.12); music ends ~207.18'),
 ('S16', 207.18, 0.20, 'terminated', 'PROCESS TERMINATED: silence/hold to 211.9 (tail -54..-75 dBFS)'),
]
for tag, t, s, tg, note in SEC_EV:
    acc.append({'t': r3(t), 's': r3(s), 'k': 'section', 'kind': 'section', 'strength': r3(s), 'tag': tg, 'note': note, 'name': tg})
for tag, t, s, note in [('layer_in', 74.17, 0.62, 'ORGANIC FORMS motif / low-band drop-out'), ('layer_in', 88.94, 0.62, 'SWITCH section layer change'),
                        ('layer_in', 103.71, 0.72, 'chorus 2 layer in'), ('layer_in', 118.48, 0.64, 'FRAGMENTS layer in'), ('bass_out', 133.25, 0.60, 'interlude: mid/high drop, low-band only'),
                        ('layer_in', 147.66, 0.72, 'EXECUTION pulse starts'), ('layer_in', 162.80, 0.78, 'chorus 3 layer in'), ('layer_in', 177.50, 0.74, 'LOVE high-band layer in'),
                        ('layer_out', 192.58, 0.60, 'outro: mid drops to ~0.02; bass+drums remain'), ('layer_out', 207.18, 0.30, 'all layers out -> silence')]:
    acc.append({'t': r3(t), 's': r3(s), 'k': 'synth', 'kind': 'synth', 'strength': r3(s), 'tag': tag, 'note': note})
# vocal accents: new display lines (first words) + keyword tokens
for l in lines:
    if l['source'] == 'locked_0_60': continue
    acc.append({'t': l['start'], 's': 0.72, 'k': 'vocal', 'kind': 'vocal', 'strength': 0.72, 'tag': l['id'], 'note': 'display-line onset'})
    for kw in l['keywords']:
        if kw['emphasis']:
            acc.append({'t': kw['start'], 's': 0.88, 'k': 'vocal', 'kind': 'vocal', 'strength': 0.88, 'tag': kw['text'], 'note': 'keyword onset'})
# dedupe vocal keyword equal to line start (keep stronger)
seen = {}
for a in acc:
    key = (a['t'], a['k'], a.get('tag'))
    if key in seen: continue
    seen[key] = 1
acc = sorted(acc, key=lambda x: (x['t'], x['k']))
acc_out = []
for a in acc:
    b = {'t': r3(a['t']), 's': r3(a.get('s', a.get('strength', 0.7))), 'k': a.get('k', a.get('kind')),
         'strength': r3(a.get('strength', a.get('s', 0.7))), 'kind': a.get('kind', a.get('k'))}
    for kk in ('beat_index', 'tag', 'note', 'name'):
        if kk in a and a[kk] is not None: b[kk] = a[kk]
    acc_out.append(b)

# ---------------- beat fit / tempo check ----------------
old_k = [a for a in old_acc if a['kind'] == 'kick']
new_k = [a for a in new_drum if a['kind'] == 'kick']
def res_ms(evs, off=0.320, per=0.4615521):
    out = []
    for a in evs:
        k = a.get('beat_index')
        if k is None: continue
        out.append((a['t'] - (off + k * per)) * 1000)
    return np.array(out)
ro = res_ms(old_k); rn = res_ms(new_k); ra = np.concatenate([ro, rn])
# per-window tempo check (every 64 beats)
tempo_windows = []
for k0 in range(0, 459, 64):
    k1 = min(459, k0 + 64)
    evs = [a for a in (old_k + new_k) if a.get('beat_index') is not None and k0 <= a['beat_index'] < k1]
    if len(evs) < 8: continue
    ks = np.array([a['beat_index'] for a in evs]); ts = np.array([a['t'] for a in evs])
    A = np.vstack([np.ones(len(ks)), ks]).T
    coef = np.linalg.lstsq(A, ts, rcond=None)[0]
    r = ts - (coef[0] + coef[1] * ks)
    tempo_windows.append({'beat_range': [k0, k1 - 1], 'time': [r3(0.320 + k0 * 0.4615521), r3(0.320 + k1 * 0.4615521)],
                          'n': int(len(evs)), 'bpm': r3(60 / coef[1]), 'period': round(float(coef[1]), 7), 'offset': r3(coef[0]), 'std_ms': r3(r.std() * 1000), 'max_ms': r3(np.abs(r).max() * 1000)})
beat_fit = {
    'method': 'kick low-band (35-130 Hz) envelope local peak per 130-BPM beat slot; robust fit; 0-60 from old ft stem (126 kicks), 60-212 from htdemucs single drums stem (259 kicks)',
    'kick_peak_offset_fitted': 0.31946, 'kick_period_fitted': 0.4615521, 'bpm_fitted': 129.996,
    'grid_offset_used': 0.320, 'grid_period_used': 0.4615521, 'bpm': 130.0,
    'kick_0_60': {'n': int(len(ro)), 'mean_ms': r3(ro.mean()), 'std_ms': r3(ro.std()), 'max_abs_ms': r3(np.abs(ro).max())},
    'kick_60_212': {'n': int(len(rn)), 'mean_ms': r3(rn.mean()), 'std_ms': r3(rn.std()), 'max_abs_ms': r3(np.abs(rn).max()), 'p95_abs_ms': r3(np.percentile(np.abs(rn), 95))},
    'kick_all': {'n': int(len(ra)), 'mean_ms': r3(ra.mean()), 'std_ms': r3(ra.std()), 'max_abs_ms': r3(np.abs(ra).max())},
    'tempo_windows_64beats': tempo_windows,
    'note': 'The 130.000 BPM grid (offset 0.320, period 0.4615521) holds for the whole 211.9 s song: kick residuals ~9 ms std in every 64-beat window; no tempo change / no half-time section in the grid. 60-212 kick mean -3.5 ms (slightly early peaks), std 9.1 ms, max 34.8 ms (<1 frame). 0-60 mean -0.54 ms, std 7.2 ms.',
}
old_dt = OLD['drum_timing']
new_dt = BE['drum_stats']
drum_timing = {
    'kick': {'n': int(len(old_k) + len(new_k)), 'mean_residual_ms': r3(ra.mean()), 'std_residual_ms': r3(ra.std()), 'max_abs_ms': r3(np.abs(ra).max()),
             'definition': 'detected 35-130 Hz kick envelope peak minus beat grid (0-60 old ft drums; 60-212 htdemucs drums)'},
    'snare_clap': {'n': int(old_dt['snare_clap']['n'] + new_dt['snare_60plus']['n']), 'mean_residual_ms': r3((old_dt['snare_clap']['mean_residual_ms'] * old_dt['snare_clap']['n'] + new_dt['snare_60plus']['mean_ms'] * new_dt['snare_60plus']['n']) / max(1, old_dt['snare_clap']['n'] + new_dt['snare_60plus']['n'])),
                    'std_residual_ms': r3(new_dt['snare_60plus']['std_ms']), 'note': '1.2-5 kHz band peaks; odd beats = backbeat 2/4; approximate (not isolated snare).'},
    'hat': {'n': int(old_dt['hat']['n'] + new_dt['hat_60plus']['n']), 'mean_residual_ms': r3(new_dt['hat_60plus']['mean_ms']), 'std_residual_ms': r3(new_dt['hat_60plus']['std_ms']), 'note': '7-15 kHz accent hits only; approximate.'},
    'attack_lead_ms': 14.0,
    'note': 'Beat grid anchored to kick peak/transient centre. Kick attack (25% low-band rise) is ~14 ms earlier; use beat-0.014 for strict attack sync. Beat grid matches old 0-60 values exactly at k=0..129.',
}

# ---------------- t_if_can ----------------
t_if_can = {
    'note': 'All "If I can" phrase starts in the song (first word onset). 59.39-61.0 word-by-word is from the old ft-stem acoustic analysis plus this pass\' vocal-stem envelope.',
    'first_phrase_words': [
        {'text': 'If', 'start': 59.39, 'end': 59.86}, {'text': 'I', 'start': 59.86, 'end': 60.04}, {'text': 'can', 'start': 60.04, 'end': 60.30},
        {'text': 'If', 'start': 60.33, 'end': 60.77}, {'text': 'I', 'start': 60.77, 'end': 60.95}, {'text': 'can', 'start': 60.95, 'end': 61.21},
        {'text': 'give', 'start': 61.21, 'end': 61.42}, {'text': 'you', 'start': 61.42, 'end': 61.62}, {'text': 'all', 'start': 61.62, 'end': 61.76},
        {'text': 'the', 'start': 61.76, 'end': 61.86}, {'text': 'STIMULATIONS', 'start': 61.86, 'end': 63.04}],
    'phrase_starts': [
        {'t': 59.39, 'text': 'If I can', 'line': 'L25'},
        {'t': 60.33, 'text': 'If I can (2nd, within L26)', 'line': 'L26'},
        {'t': 66.42, 'text': 'If I can make you happy', 'line': 'L29'},
        {'t': 103.68, 'text': 'If I can', 'line': 'L49'},
        {'t': 104.39, 'text': 'If I can feel your VIBRATIONS', 'line': 'L50'},
        {'t': 118.56, 'text': 'If I can', 'line': 'L59'},
        {'t': 119.50, 'text': 'If I can erase all the pointless FRAGMENTS', 'line': 'L60'},
        {'t': 162.80, 'text': 'If I can (chorus 3, 1st)', 'line': 'L67'},
        {'t': 163.78, 'text': 'If I can (chorus 3, 2nd, within L67)', 'line': 'L67'},
        {'t': 170.25, 'text': 'If I can have you back', 'line': 'L69'},
    ],
}

# ---------------- residual risks / notes ----------------
residual_risks = [
    'Internal words of L27/L28 (Then I can / Then I can be your only SATISFACTION, 63.05-66.40): fast sung passage; line starts are acoustic (63.05, 63.76), SATISFACTION start 65.78 anchored on the /s/ burst (65.76-65.84) and CTC 65.83-65.87, but word boundaries I/can/be/your/only can be off by +-0.1-0.2 s. LRC prior for these lines (63.05/63.78/64.84) was up to 0.9 s early on SATISFACTION and is NOT used.',
    'L29 "If I can make you happy": onset 66.42 is acoustic (dip 66.42-66.46, rise 66.48; CTC word "If" 66.89 = vowel after held If; Whisper large heard "But surely, I can make you happy" from 66.18). A CTC hypothesis probe slightly favoured "If I can, I can make you happy" (0.379 vs 0.338) - wording/word split uncertain; total span 66.42-68.52 is solid. If the actual lyric repeats "if I can", the second If would be ~66.50-66.70 and "I can make you happy" 66.89-68.52.',
    'L45 "Oh my switch role" (95.72-97.60): audio evidence points to the sung words possibly being "I will switch my role" (Whisper large; CTC probe 0.230 vs 0.147; clear dips 96.55-96.75 and 97.15-97.23). Display text kept official; timings cover 95.72-97.60; role word start is 97.25 under the official split, or 96.79 if "my" sits at 96.79-97.15. Low visual risk at line level.',
    'L30 "I will run the EXECUTION": I/will/run are 68.68/68.85/69.11, the=69.35 (large) or 69.57 (base), EXECUTION=69.65 (acoustic: sibilant 69.68-69.80, vowel 69.80; CTC large 69.63). Whisper put EXECUTION at 69.30 (early).',
    'L37 "If I\'m a tabby cat": start 81.60 vs CTC 81.64; the previous word ANTIOXIDANTS ends with a sibilant at 81.51-81.55, so 81.60-81.64 is a narrow valley; +-0.05 s.',
    'L38 "Then you\'re the proof of my EXISTENCE" start 86.76 (fricative 86.77); CTC 86.85. +-0.05 s.',
    'L42 "To F to M" (90.45-92.16): F and M are sustained/vowel-like; F=90.72 and M=91.74 are estimated (base F 90.76/M 91.68, large F 91.24/M 91.96). Line start 90.45 (CTC 90.46-90.48) is solid.',
    'L46/L47 "To S to M" / "So we can enter": M start 99.28 (base/large 99.29-99.35); So onset 99.45 (sibilant 99.45-99.53, vowel 99.57; CTC 99.49-99.55). +-0.05 s.',
    'L49/L50 "If I can / If I can feel your VIBRATIONS": L49 words I=104.03, can=104.20 are inferred from energy dips (CTC I 104.22, can 104.38; it merged first "If I can" vowels); L50 If=104.39 (energy, CTC 104.72 = vowel), VIBRATIONS=106.06 (base CTC + energy jump; large CTC 106.48 is late). +-0.1 s on inner words.',
    'L56/L57 "You have left" repeats: starts 112.49, 113.43, 114.36, 115.26, 116.20 from base+large CTC; LRC prior had 112.03, 113.10, 114.16, 114.96, 116.04 (irregular, ~0.35-0.45 s early). Energy dips (112.30, 112.82, 113.70, 114.10/114.18, 115.04/115.12, 115.92/116.00) support the CTC spacing; +-0.06 s.',
    'L64 "You have made some": start 129.08 from CTC base/large; an energy valley/onset at 128.65-128.67 suggests the acoustic "You" may start as early as 128.70 (-0.38 s). We keep 129.08 to avoid running ahead of the vowel; flag as uncertain.',
    'L65 EXECUTION x12: first onset 147.66 is the vocal/mix rise (soft start 147.66-147.88; main vowel 147.92-148.00; CTC 148.02). 2nd-12th starts 149.00...158.23 from CTC large (=base within 0.04 s), regular 0.92 s spacing. If a visual wants the vowel hit instead of the soft onset, add +0.26 s to the first (148.02). Last one spans 158.23-159.04.',
    'L66 count words: EIN 159.08, DOS 159.58, TROIS 159.98, NE 160.42, FEM 160.90, LIU 161.22, EXECUTION 161.82. LRC prior (158.74/159.26/159.80/160.33/160.49/160.86/161.12) is ~0.3-0.5 s early and NE/FEM too close; energy valleys (159.04-06, 159.42-52, 159.94, 160.30-38, 160.70-86, 161.18, 161.58-80) are consistent with our values. NE and LIU are short (0.24-0.32 s) so +-0.04 s.',
    'L67/L68 chorus 3: the official lyric repeats "If I can" / "Then I can" (If I can / If I can give them all the EXECUTION; Then I can / Then I can be your only EXECUTION); CTC word starts for the repeated phrases were re-run with the repeated text. Base vs large differ by up to 0.3 s on L68 THEN (166.18 vs 166.48) and some inner words (I/CAN/YOUR); base values used for L68. L67 is consistent across base/large (+-0.04 s).',
    'L69 "If I can have you back": start 170.25 (CTC base 170.22/large 170.25); energy probe suggested valley 169.84 / onset 169.92 (= LRC), with EXECUTION tail possibly extending to ~170.35. +-0.15 s.',
    'L70 "I will run the EXECUTION": I=172.03 (energy onset 172.00-172.04; CTC 172.07-172.11), EXECUTION=173.00 (CTC 172.99-173.01); +-0.06 s.',
    'L71 "Though we are trapped": start 173.89 (large 173.89, LRC 173.91; base 173.57). +-0.1 s.',
    'L73-L78 LOVE: "I\'ve studied" and "Question me" are each sung twice; CTC was re-run with the repeated text (base/large agree within 0.05 s). LO-O-OVE starts: 180.08 (energy onset), 184.23 (CTC), 187.90 (energy/CTC), 191.62 (CTC). L74/L75 inner words derive from large CTC; +-0.06 s. "Though you are free" 188.59, "I am trapped" 190.10, "Trapped in" 190.94: CTC; +-0.06 s.',
    'L79 final EXECUTION: onset 206.00 (vocal stem -53.5 dB at 205.98 -> -30.7 at 206.02 -> -14.4 at 206.06; mix rise from 206.02; CTC large 206.06; LRC 206.42 is late). Vocal ends 207.12; music fades out by ~207.2; 207.25-211.9 is silence. If visuals use the vowel peak, 206.06; the 206.00-206.06 pre-onset is -30..-14 dB.',
    'Audio/visual handoff: 0-60 locked to old timeline; 59.39 "If" & 60.04 "can" unchanged. L25 "If I can" crosses 60.0 (end 60.30; second If 60.33).',
    'The 211.907 s FLAC ends with ~4.7 s of near-silence: music is gone by 207.25, RMS -54 dB at 207.5 s, -65 dB later. The final 4.6 s (207.3-211.9) should be treated as a silent hold / credits card, not as music.',
    'No human listening pass was done; all times come from signal energy (vocal stem, mix bands), two Wav2Vec2 CTC models and Whisper large-v3 for 0-103 s. Whisper large-v3 could only run 0-103.22 s (CPU/time limits); tail whisper (small.en) hallucinated EXECUTION loops and was discarded.',
]
notes = ('Full-song audio timeline for Mili - world.execute(me); (duration 211.900 s = 6357 frames @30 fps; source FLAC 211.906667 s). '
         '0-60 s: locked copy of work/analysis/timeline.json (25 lines, 130 beats, 1801 energy points). '
         '60-211.9 s: 98 display lines following work/render/js/after/cues.js structure (L26-L123, unique ids in same order); words/keys from Wav2Vec2-base + Wav2Vec2-large-960h-lv60-self CTC block forced alignment on the vocal stem '
         '(0-65 s old htdemucs_ft vocal stem, 65-212 s htdemucs single vocal stem separated from master_after60.wav), with acoustic onset overrides from the vocal-stem 2.5 ms energy envelope and mix bands. '
         'All 12 EXECUTION starts (147.66, 149.00, 149.92, 150.84, 151.76, 152.70, 153.62, 154.53, 155.47, 156.39, 157.31, 158.23), the 6 count words (EIN 159.08, DOS 159.58, TROIS 159.98, NE 160.42, FEM 160.90, LIU 161.22), the 13th EXECUTION 161.82, the three LOVE-section LO-O-OVE starts and the final EXECUTION (206.00) were measured individually. '
         'Key corrections vs the FMV-LRC prior: EXECUTION x12 starts at 147.66 (not 147.57; vowel 148.02); count-to-six is ~0.3-0.5 s later than LRC; SATISFACTION 65.78 (LRC 64.84); "If I can make you happy" starts 66.42; "If I can be your only" phrase 63.76; "You have left" repeats 112.49/113.43/114.36/115.26/116.20; LOVE LO-O-OVE starts 180.08/184.23/187.90/191.62; "I\'ve studied" and "Question me" are each sung twice; final EXECUTION 206.00 (not 206.42); music ends ~207.18 and 207.25-211.9 is silence. '
         'Beat grid: 130.000 BPM whole song (offset 0.320 s, period 0.4615521 s), 459 beats k=0..458, 115 downbeats; kick residual std 9.1 ms (60-212), 7.2 ms (0-60) - no tempo change. '
         'Energy: 30 fps full-song curve (6358 points t=i/30, 0..211.9), robust-normalized over the full song (so 0-60 energy values differ slightly from the old first-60-only normalization; visual relative shape is unchanged). '
         'See ALIGN_AFTER.md and SCHEDULE_DRAFT.md for methods/evidence and residual risks.')

# ---------------- assemble timeline ----------------
energy = dict(BE['energy'])
timeline = {
    'file': 'work/analysis/after/timeline_after.json', 'version': 'full-song-1.0', 'fps': 30, 'duration': 211.9, 'duration_audio': 211.906667, 'frames': 6357,
    'bpm': 130.0, 'beat_period': 0.4615521, 'beat_offset': 0.320, 'time_signature': '4/4',
    'beats': BE['beats'], 'downbeats': BE['downbeats'], 'beat_count': BE['beat_count'],
    'lines': lines, 'lyrics': lines,           # 'lyrics' kept as alias (same objects) for old consumers
    'accents': acc_out,
    'sections': sections,
    'energy': energy, 'energy_curve': energy,  # both names point to full-song 30 fps curve
    'energy_grid': {'fps': 30, 'start': 0.0, 'step': 1 / 30, 'n': len(energy['times']), 'last': energy['times'][-1], 'index_rule': 'i = round(t*30)'},
    't_if_can': t_if_can,
    'key_moments': CUE, 'cue': CUE, 'executions': executions, 'lefts': lefts,
    'beat_fit': beat_fit, 'drum_timing': drum_timing,
    'audio': {'master_full': 'work/render/audio/master_full.wav', 'master_after60': 'work/render/audio/master_after60.wav',
              'format': '48 kHz / stereo / 24-bit PCM WAV', 'full_duration': 211.906667, 'after60_duration': 151.906667,
              'music_end': r3(music_end), 'silence_from': 207.3, 'silence_rms_db': [-54.0, -65.0],
              'vocal_end': 207.12, 'final_execution_onset': 206.00},
    'residual_risks': residual_risks, 'notes': notes,
    'sources': {'old_timeline': 'work/analysis/timeline.json', 'cues_prior': 'work/render/js/after/cues.js (lrc_prior_from_cues.json)',
                'whisper_large': 'work/analysis/after/whisper_full.json (0-103.22 s)', 'ctc_base': 'forced_align_blocks_base.json', 'ctc_large': 'forced_align_blocks_large.json',
                'vocal_stem': 'vocals_full48k.wav (0-65 old ft + 65-212 htdemucs single)', 'energy_accents': 'beats_energy.json'},
}
(ROOT / 'timeline_after.json').write_text(json.dumps(timeline, ensure_ascii=False, indent=1), encoding='utf-8')

# ---------------- cues_after.json ----------------
cue_lines = []
for l in lines:
    if l['start'] < 60.0 and l['id'] != 'L25':
        continue
    cue_lines.append({'id': l['id'], 'start': l['start'], 'end': l['end'], 'text': l['text'],
                      'keywords': [{'text': k['text'], 'start': k['start'], 'end': k['end']} for k in l['keywords']],
                      'confidence': l['confidence']})
cues = {
    'fps': 30, 'duration': 211.9, 'frames': 6357, 'handoff': 60.0,
    'note': 'Compact picture-facing cues for 60.0-211.9 s. Same ids/times as timeline_after.json lines (L25 included as the 60 s handoff line). Display-line structure = cues.js LINES (L26-L123); times refined. key_moments uses the same keys as work/render/js/after/cues.js CUE.',
    'lines': cue_lines,
    'key_moments': CUE, 'executions': executions, 'lefts': lefts,
    'finalExe': 206.00, 'musicEnd': CUE['musicEnd'], 'silenceFrom': 207.30,
    'sections': [{'id': s['id'], 'name': s['name'], 'short': s['short'], 'start': s['start'], 'end': s['end'], 'energy': s['energy']} for s in sections if s['end'] > 60.0],
    'beat_grid': {'bpm': 130.0, 'period': 0.4615521, 'offset': 0.320, 'beats': [b for b in BE['beats'] if b >= 59.0], 'downbeats': [b for b in BE['downbeats'] if b >= 59.0]},
    'residual_risks': residual_risks,
}
(ROOT / 'cues_after.json').write_text(json.dumps(cues, ensure_ascii=False, indent=1), encoding='utf-8')

print('timeline_after.json: lines', len(lines), 'accents', len(acc_out), 'sections', len(sections), 'energy', len(energy['times']),
      'beats', len(BE['beats']), 'downbeats', len(BE['downbeats']), 'music_end', r3(music_end))
print('cues_after.json: lines', len(cue_lines), 'keys', len(CUE), 'executions', len(executions), 'lefts', len(lefts))
print('kick residuals: all', beat_fit['kick_all'], '60+', beat_fit['kick_60_212'])
print('tempo windows:', [(w['time'][0], w['bpm'], w['std_ms']) for w in tempo_windows])
