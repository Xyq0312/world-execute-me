"""Self-check for timeline_after.json / cues_after.json (structure, consistency, onset sanity, CTC agreement)."""
import json
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent
TL = json.loads((ROOT / 'timeline_after.json').read_text(encoding='utf-8'))
CU = json.loads((ROOT / 'cues_after.json').read_text(encoding='utf-8'))
OLD = json.loads((ROOT.parent / 'timeline.json').read_text(encoding='utf-8'))
BASE = json.loads((ROOT / 'forced_align_blocks_base.json').read_text(encoding='utf-8'))
LARGE = json.loads((ROOT / 'forced_align_blocks_large.json').read_text(encoding='utf-8'))
VF = np.load(ROOT / 'vocal_feats.npz'); T = VF['t']; DB = VF['db20']; DB40 = VF['db40']; HI = VF['hi_s']
errors = []; warnings = []

def idx(t): return int(np.clip(round(t / 0.0025), 0, len(T) - 1))
def db_at(t): return float(DB[idx(t)])
def flat(doc):
    out = {}
    for blk in doc['blocks']:
        for pl in blk['lines']:
            out[pl['line_id']] = pl['words']
    return out
B = flat(BASE); L = flat(LARGE)

lines = TL['lines']
# 1. counts / ids
if len(lines) != 123: errors.append(f'line count {len(lines)} != 123')
ids = [l['id'] for l in lines]
if ids != [f'L{i:02d}' for i in range(1, 124)]: errors.append('ids not L01..L123')
# 2. old 0-60 locked
for i in range(25):
    ol = OLD['lyrics'][i]; nl = lines[i]
    for k in ('start', 'end', 'text'):
        if ol[k] != nl[k]: errors.append(f'old line {ol["id"]} {k} changed: {ol[k]} -> {nl[k]}')
# 3. ordering / ranges
for i, l in enumerate(lines):
    if not (0 <= l['start'] < l['end'] <= 211.9): errors.append(f'{l["id"]} bad range {l["start"]}-{l["end"]}')
    if i and l['start'] < lines[i - 1]['start']: errors.append(f'{l["id"]} start before previous')
    if i and lines[i - 1]['end'] > l['start'] + 0.001: errors.append(f'{lines[i-1]["id"]} end {lines[i-1]["end"]} > {l["id"]} start {l["start"]}')
    ws = l['words']
    if not ws: errors.append(f'{l["id"]} no words')
    for j, w in enumerate(ws):
        if w['end'] <= w['start']: errors.append(f'{l["id"]}/{w["text"]} bad word range')
        if j and w['start'] < ws[j - 1]['start']: errors.append(f'{l["id"]} words not sorted')
        if w['start'] < l['start'] - 0.001 or w['end'] > l['end'] + 0.25: errors.append(f'{l["id"]}/{w["text"]} word outside line ({w["start"]}-{w["end"]} vs {l["start"]}-{l["end"]})')
    if l.get('source') == 'refined_after60':
        for k in l['keywords']:
            if not any(w['text'] == k['text'] and abs(w['start'] - k['start']) < 0.001 for w in ws): errors.append(f'{l["id"]} keyword {k["text"]} not in words')
    if not l['keywords']: errors.append(f'{l["id"]} no keywords')
# 4. cues consistency
cl = CU['lines']
if len(cl) != 99: errors.append(f'cues lines {len(cl)} != 99 (L25..L123)')
by_id = {l['id']: l for l in lines}
for c in cl:
    l = by_id.get(c['id'])
    if not l: errors.append(f'cue {c["id"]} missing in timeline'); continue
    if abs(c['start'] - l['start']) > 0.001 or abs(c['end'] - l['end']) > 0.001 or c['text'] != l['text']:
        errors.append(f'cue {c["id"]} mismatch with timeline')
if abs(CU['finalExe'] - CU['key_moments']['finalExe']) > 1e-9: errors.append('finalExe mismatch')
# 5. key moments vs line starts
keymap = {'stim': 'STIMULATIONS', 'satisfaction': 'SATISFACTION', 'happy': 'If I can make you happy', 'exeHappy': 'EXECUTION',
          'trapped': 'Though we are trapped', 'strange': 'In this strange strange', 'sim2': 'SIMULATION', 'forms': "If I'm an eggplant",
          'nutrients': 'NUTRIENTS', 'tomato': "If I'm a tomato", 'antioxidants': 'ANTIOXIDANTS', 'tabby': "If I'm a tabby cat",
          'enjoyment': 'ENJOYMENT', 'god': "If I'm the only god", 'existence': 'EXISTENCE', 'switch': 'Switch my gender', 'gender': 'Switch my gender',
          'fToM': 'To F to M', 'amPm': 'From AM to PM', 'role': 'Oh my switch role', 'sToM': 'To S to M', 'trance': 'The trance, the trance',
          'vibIf': 'If I can', 'vibrations': 'VIBRATIONS', 'thenCanV': 'Then I can', 'completion': 'COMPLETION', 'left': 'Though you have left',
          'leftMe': 'You have left me in', 'isolation': 'ISOLATION', 'fragIf': 'If I can', 'fragments': 'FRAGMENTS', 'maybe': 'Then maybe',
          'disheartened': 'DISHEARTENED', 'challenge': 'Challenging your God', 'madeSome': 'You have made some', 'illegal': 'ILLEGAL ARGUMENTS',
          'exeStart': 'EXECUTION', 'ein': 'EIN', 'dos': 'DOS', 'trois': 'TROIS', 'ne': 'NE', 'fem': 'FEM', 'liu': 'LIU', 'aftermath': 'If I can',
          'exeOnly': 'If I can give them all the', 'haveBack': 'If I can have you back', 'trapped2': 'Though we are trapped', 'trappedAh': 'We are trapped ah',
          'love': "I've studied", 'loveProper': "I've studied how to properly", 'love1': 'LO-O-OVE', 'question': 'Question me',
          'answerAll': 'Question me I can answer all', 'love2': 'LO-O-OVE', 'algebraic': 'I know the algebraic expression of', 'love3': 'LO-O-OVE',
          'free': 'Though you are free', 'iAmTrapped': 'I am trapped', 'trappedIn': 'Trapped in', 'love4': 'LO-O-OVE', 'finalExe': 'EXECUTION'}
km = CU['key_moments']
km_bad = []
for k, txt in keymap.items():
    v = km[k]
    cands = [l for l in lines if l['start'] >= 60.0 and l['text'] == txt]
    # choose candidate closest in time (handles repeated lines)
    if not cands: km_bad.append((k, txt, 'no line')); continue
    if min(abs(c['start'] - v) for c in cands) > 0.001:
        km_bad.append((k, txt, v, [c['start'] for c in cands]))
if km_bad: errors.append(f'key_moments not matching line starts: {km_bad}')
for i, e in enumerate(CU['executions']):
    exp = lines[80 + i]['start'] if i < 12 else lines[98]['start']
    if abs(e - exp) > 0.001: errors.append(f'executions[{i}] {e} != line start {exp}')
for i, e in enumerate(CU['lefts']):
    exp = lines[64 + i]['start']
    if abs(e - exp) > 0.001: errors.append(f'lefts[{i}] {e} != line start {exp}')

# 6. CTC comparison (sentence-first-word only)
BASE_SENT = ['L26','L27','L28','L29','L30','L31','L32','L33','L34','L35','L36','L37','L38','L39','L40','L41','L42','L43','L44','L45','L46','L47','L48','L49','L50','L51','L52','L53','L54','L55','L56','L57','L58','L59','L60','L61','L62','L63','L64','L65','L66','L67','L68','L69','L70','L71','L72','L73','L74','L75','L76','L77','L78','L79']
sent_first = {}
for l in lines:
    if l.get('source') != 'refined_after60': continue
    sid = l['sentence_id']
    if sid not in sent_first: sent_first[sid] = l['start']
diffs_b = []; diffs_l = []
for sid in BASE_SENT:
    fs = sent_first[sid]
    diffs_b.append((sid, round(fs - B[sid][0]['start'], 3)))
    diffs_l.append((sid, round(fs - L[sid][0]['start'], 3)))
def stats(d):
    a = np.array([x[1] for x in d]); return {'n': len(a), 'mean_s': round(float(a.mean()), 3), 'mean_abs_s': round(float(np.abs(a).mean()), 3), 'max_abs_s': round(float(np.abs(a).max()), 3), 'median_abs_s': round(float(np.median(np.abs(a))), 3)}
outliers = [x for x in diffs_l if abs(x[1]) > 0.2]

# 7. acoustic sanity for all new line starts (and emphasized keyword starts)
def valley_before(c, back=0.35):
    a = idx(c - back); z = idx(c)
    seg = DB40[a:z + 1]
    if len(seg) < 3: return c, -99.0
    vi = int(np.argmin(seg)); return float(T[a + vi]), float(seg[vi])
rows = []
for l in lines:
    if l.get('source') != 'refined_after60': continue
    for tag, c in [('line', l['start'])] + [(f'kw:{k["text"]}', k['start']) for k in l['keywords'] if k.get('emphasis')]:
        v = db_at(c); vb = db_at(c - 0.06); vt, vv = valley_before(c)
        rows.append({'id': l['id'], 'tag': tag, 't': c, 'db': round(v, 1), 'db_60ms_before': round(vb, 1), 'valley_t': round(vt, 3), 'valley_db': round(vv, 1), 'since_valley': round(c - vt, 3)})
early = [r for r in rows if r['db_60ms_before'] > -16 and r['db_60ms_before'] > r['db'] + 2]   # already loud and falling before start
before_rise = [r for r in rows if r['db'] < -22]                                               # quiet at start (start before the rise)
inside = [r for r in rows if r['db'] > -9]                                                     # already at vowel peak level (possible late)
since_big = [r for r in rows if r['since_valley'] > 0.25]

# 8. keyword / line onset not before detected acoustic onset (energy rise)
def acoustic_onset(c, back=0.35):
    a = idx(c - back); z = idx(c + 0.06)
    seg = DB40[a:z + 1]
    if len(seg) < 8: return c
    vi = int(np.argmin(seg[:max(3, z - idx(c - 0.02))])); v = seg[vi]
    for i in range(vi, len(seg)):
        if seg[i] >= v + 4 and seg[min(i + 8, len(seg) - 1)] >= v + 2:
            return float(T[a + i])
    return c
early_vs_auto = []
for r in rows:
    ao = acoustic_onset(r['t'])
    r['auto_onset'] = round(ao, 3); r['final_minus_auto'] = round(r['t'] - ao, 3)
    if r['t'] < ao - 0.04:
        early_vs_auto.append(r)

res = {
    'ok': len(errors) == 0,
    'errors': errors, 'warnings': warnings,
    'counts': {'lines': len(lines), 'new_lines': sum(1 for l in lines if l.get('source') == 'refined_after60'), 'keywords_total': sum(len(l['keywords']) for l in lines),
               'words_total': sum(len(l['words']) for l in lines), 'beats': len(TL['beats']), 'downbeats': len(TL['downbeats']), 'accents': len(TL['accents']),
               'sections': len(TL['sections']), 'energy_points': len(TL['energy']['times']), 'cues_lines': len(CU['lines']), 'key_moments': len(CU['key_moments'])},
    'ctc_first_word_agreement': {'vs_base': stats(diffs_b), 'vs_large': stats(diffs_l), 'outliers_vs_large_gt_0.2s': outliers},
    'onset_sanity': {'n_starts_checked': len(rows), 'possible_early_already_loud_before': early, 'quiet_at_start_before_rise': before_rise,
                     'at_vowel_peak_possible_late': inside, 'more_than_0.25s_after_valley': since_big,
                     'earlier_than_auto_energy_onset_by_more_than_40ms': early_vs_auto,
                     'final_minus_auto_energy_onset': {'mean_s': round(float(np.mean([r['final_minus_auto'] for r in rows])), 3),
                                                        'median_s': round(float(np.median([r['final_minus_auto'] for r in rows])), 3),
                                                        'p95_s': round(float(np.percentile([r['final_minus_auto'] for r in rows], 95)), 3),
                                                        'max_s': round(float(np.max([r['final_minus_auto'] for r in rows])), 3)}},
    'rows': rows,
}
(ROOT / 'selfcheck.json').write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
print('OK' if res['ok'] else 'ERRORS', 'n_errors', len(errors))
for e in errors[:20]: print(' ERR', e)
print('counts:', res['counts'])
print('CTC agreement vs base:', res['ctc_first_word_agreement']['vs_base'])
print('CTC agreement vs large:', res['ctc_first_word_agreement']['vs_large'])
print('outliers vs large >0.2s:', outliers)
print('onset sanity: checked', len(rows), 'early_loud', len(early), 'quiet_at_start', len(before_rise), 'inside/peak', len(inside), 'far_after_valley', len(since_big), 'earlier_than_auto', len(early_vs_auto))
print('final - auto onset:', res['onset_sanity']['final_minus_auto_energy_onset'])
print('quiet_at_start:', [(r['id'], r['t'], r['db'], r['tag']) for r in before_rise][:20])
print('early_loud:', [(r['id'], r['t'], r['db_60ms_before'], r['db']) for r in early][:20])
print('earlier_than_auto:', [(r['id'], r['t'], r['auto_onset'], r['final_minus_auto']) for r in early_vs_auto][:20])
